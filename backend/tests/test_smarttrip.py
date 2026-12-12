"""
Automated pytest suite for SmartTrip Planner backend.
Covers verified carbon calculations, Overpass route grounding, AI fallback chain,
itinerary hash caching, promo validation, and health/persistence reporting.
"""

import asyncio
import importlib.util
import json
import os
import sys
import types
from unittest.mock import MagicMock, patch

import pytest

# Ensure backend directory is importable and external network geo calls are disabled in unit tests
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("DISABLE_EXTERNAL_GEO", "true")

# Fallback stubs only when auth/rate-limit packages aren't installed locally
if importlib.util.find_spec("jose") is None:
    jose_mod = types.ModuleType("jose")
    jose_mod.JWTError = Exception
    jose_mod.jwt = types.SimpleNamespace(encode=lambda *a, **k: "tok", decode=lambda *a, **k: {})
    sys.modules["jose"] = jose_mod

if importlib.util.find_spec("passlib") is None:
    passlib_ctx = types.ModuleType("passlib.context")
    passlib_ctx.CryptContext = lambda *a, **k: types.SimpleNamespace(hash=lambda p: p, verify=lambda p, h: p == h)
    passlib_mod = types.ModuleType("passlib")
    passlib_mod.context = passlib_ctx
    sys.modules["passlib"] = passlib_mod
    sys.modules["passlib.context"] = passlib_ctx

if importlib.util.find_spec("slowapi") is None:
    slowapi_mod = types.ModuleType("slowapi")
    slowapi_mod.Limiter = lambda *a, **k: types.SimpleNamespace(limit=lambda *a, **k: (lambda f: f))
    slowapi_mod._rate_limit_exceeded_handler = lambda *a, **k: None
    slowapi_util = types.ModuleType("slowapi.util")
    slowapi_util.get_remote_address = lambda *a, **k: "127.0.0.1"
    slowapi_err = types.ModuleType("slowapi.errors")
    slowapi_err.RateLimitExceeded = Exception
    sys.modules["slowapi"] = slowapi_mod
    sys.modules["slowapi.util"] = slowapi_util
    sys.modules["slowapi.errors"] = slowapi_err

from services.eco_calculator import (  # noqa: E402
    EMISSION_FACTORS_KG_PER_KM,
    calculate_carbon_and_eco_score,
)
from services.places_service import enrich_itinerary_with_routes, haversine_km  # noqa: E402
from services import ai_service  # noqa: E402
from routes.trip_routes import PromoValidationRequest, validate_promo_code  # noqa: E402
from fastapi import HTTPException  # noqa: E402


def _run_async(coro):
    if sys.platform == "win32":
        async def _sync_to_thread(fn, *args, **kwargs):
            return fn(*args, **kwargs)

        async def _sync_wait_for(aw, timeout=None):
            return await aw

        with patch.object(asyncio, "to_thread", _sync_to_thread), patch.object(
            asyncio, "wait_for", _sync_wait_for
        ):
            try:
                while True:
                    coro.send(None)
            except StopIteration as exc:
                return exc.value
    return asyncio.run(coro)


def test_eco_calculator_real_formula_and_savings():
    res = calculate_carbon_and_eco_score("Manali", duration=3, travel_style="Balanced", eco_focus=True)
    assert res["emissions_kg"]["train"] < res["emissions_kg"]["bus"]
    assert res["emissions_kg"]["bus"] < res["emissions_kg"]["car"]
    assert res["emissions_kg"]["car"] < res["emissions_kg"]["flight"]
    assert res["savings_vs_flight_kg"] > 0
    assert "kg CO₂ vs flight" in res["headline"]
    assert str(EMISSION_FACTORS_KG_PER_KM["train"]) in res["formula"]
    assert 55 <= res["eco_score"] <= 98


def test_haversine_and_route_enrichment():
    dist = haversine_km(25.5788, 91.8933, 25.5950, 91.9100)
    assert 2.0 < dist < 3.0

    sample_itinerary = {
        "destination": "Shillong",
        "daily_plan": [
            {
                "day": 1,
                "title": "Waterfalls & Lakes",
                "activities": [
                    {"time": "Morning", "activity": "Visit Umiam Lake", "location": "Umiam Lake"},
                    {"time": "Afternoon", "activity": "Walk Ward's Lake", "location": "Ward's Lake"},
                ],
            }
        ],
    }
    geo_data = {
        "coords": (25.5788, 91.8933),
        "places": [
            {"name": "Umiam Lake", "category": "Attraction", "lat": 25.6500, "lon": 91.8900},
            {"name": "Ward's Lake", "category": "Park", "lat": 25.5750, "lon": 91.8860},
        ],
    }
    enriched = enrich_itinerary_with_routes(sample_itinerary, geo_data)
    stops = enriched["daily_plan"][0]["route_stops"]
    assert len(stops) == 2
    assert stops[0]["verified_osm"] is True
    assert stops[1]["verified_osm"] is True
    assert stops[1]["distance_from_prev_km"] > 5.0
    assert stops[1]["travel_time_min"] >= 3
    assert enriched["total_route_km"] if "total_route_km" in enriched else enriched["daily_plan"][0]["total_route_km"] > 5.0


def test_ai_fallback_chain_and_hash_cache():
    ai_service.ITINERARY_CACHE.clear()
    fake_gemini_json = json.dumps({
        "destination": "Goa",
        "duration": "2 days",
        "budget_summary": {"total": "₹12,000"},
        "eco_score": 50,  # should be overridden by verified eco_calculator
        "highlights": ["Palolem Beach", "Fontainhas"],
        "tags": ["Beach"],
        "daily_plan": [
            {
                "day": 1,
                "title": "South Goa",
                "activities": [{"time": "Morning", "activity": "Palolem walk", "location": "Palolem Beach"}],
                "meals": {"breakfast": "Poi"},
                "accommodation": "Eco Cottage",
                "eco_tip": "Carry bottle",
                "daily_cost": "₹6,000",
            }
        ],
    })

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {
        "candidates": [{"content": {"parts": [{"text": fake_gemini_json}]}}]
    }

    with patch.object(ai_service, "GEMINI_AVAILABLE", True), patch.object(
        ai_service, "GEMINI_API_KEY", "test-key"
    ), patch("requests.post", return_value=mock_resp):
        first = _run_async(ai_service.generate_itinerary("Goa", 2, 12000, "Relaxation", True))
        assert first["cached"] is False
        assert "Google Gemini" in first["_ai_provider"]
        assert first["eco_score"] > 50  # overridden by deterministic carbon calculator
        assert "carbon_analysis" in first

    # Second identical call must hit cache without calling Gemini
    second = _run_async(ai_service.generate_itinerary("Goa", 2, 12000, "Relaxation", True))
    assert second["cached"] is True


def test_ai_fallback_to_offline_template_when_gemini_fails():
    ai_service.ITINERARY_CACHE.clear()
    with patch.object(ai_service, "GEMINI_AVAILABLE", False):
        res = _run_async(ai_service.generate_itinerary("Jaipur", 2, 10000, "Cultural", True))
        assert "Template Engine" in res["_ai_provider"]
        assert len(res["daily_plan"]) == 2
        assert res["carbon_analysis"]["savings_vs_flight_kg"] > 0


def test_server_side_promo_validation():
    ok_monsoon = validate_promo_code(PromoValidationRequest(code="monsoon20", total_price=15000))
    assert ok_monsoon["valid"] is True
    assert ok_monsoon["discount_amount"] == 3000

    ok_first = validate_promo_code(PromoValidationRequest(code="FIRSTTRIP", total_price=12000))
    assert ok_first["discount_amount"] == 1500

    with pytest.raises(HTTPException) as exc_min:
        validate_promo_code(PromoValidationRequest(code="FIRSTTRIP", total_price=8000))
    assert exc_min.value.status_code == 400

    with pytest.raises(HTTPException) as exc_bad:
        validate_promo_code(PromoValidationRequest(code="FAKE99", total_price=15000))
    assert exc_bad.value.status_code == 400


def test_google_oauth_endpoint_invalid_and_mocked_token():
    from models.user import GoogleLoginRequest
    from routes.auth_routes import google_login

    class _DummyQuery:
        def __init__(self, user=None):
            self._user = user
        def filter(self, *a, **k):
            return self
        def first(self):
            return self._user

    class _DummyDB:
        def __init__(self):
            self.added = []
        def query(self, *a, **k):
            return _DummyQuery(None)
        def add(self, obj):
            self.added.append(obj)
        def commit(self):
            pass
        def refresh(self, obj):
            pass

    # Invalid Google token must fail cleanly with HTTP 400
    with patch("google.oauth2.id_token.verify_oauth2_token", side_effect=ValueError("bad token")):
        with pytest.raises(HTTPException) as exc_google:
            google_login(GoogleLoginRequest(credential="bad-token"), db=_DummyDB())
        assert exc_google.value.status_code == 400

    # Valid Google token payload creates user and returns bearer JWT
    db = _DummyDB()
    with patch("google.oauth2.id_token.verify_oauth2_token", return_value={"email": "srishti.test@example.com", "name": "Srishti"}):
        tok = google_login(GoogleLoginRequest(credential="valid-google-token"), db=db)
        assert tok.token_type == "bearer"
        assert tok.user.email == "srishti.test@example.com"
        assert tok.user.name == "Srishti"
        assert len(db.added) == 1
