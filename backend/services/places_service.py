"""
Real Places Grounding & Route Distance Service using OpenStreetMap (Nominatim + Overpass).
Fetches verified real POIs around an Indian destination, provides them to Gemini,
clusters stops, and computes stop-to-stop Haversine distances and travel times.
"""

import math
import os
import requests

# Curated fallback coordinates for popular Indian destinations (avoids Nominatim dependency failures)
KNOWN_COORDS = {
    "manali": (32.2396, 77.1887),
    "goa": (15.4909, 73.8278),
    "jaipur": (26.9124, 75.7873),
    "kerala": (9.9312, 76.2673),
    "kochi": (9.9312, 76.2673),
    "munnar": (10.0889, 77.0595),
    "rishikesh": (30.0869, 78.2676),
    "udaipur": (24.5854, 73.7125),
    "darjeeling": (27.0410, 88.2663),
    "hampi": (15.3350, 76.4600),
    "varanasi": (25.3176, 82.9739),
    "coorg": (12.3375, 75.8069),
    "shillong": (25.5788, 91.8933),
    "ladakh": (34.1526, 77.5771),
    "leh": (34.1526, 77.5771),
    "shimla": (31.1048, 77.1734),
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute great-circle distance in km between two WGS84 coordinates."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def geocode_india(destination: str) -> tuple[float, float] | None:
    """Resolve destination coordinates from known table or Nominatim API."""
    clean = (destination or "").strip().lower()
    for key, coords in KNOWN_COORDS.items():
        if key in clean:
            return coords

    if os.getenv("DISABLE_EXTERNAL_GEO", "").lower() == "true":
        return None

    try:
        resp = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": f"{destination}, India", "format": "json", "limit": 1},
            headers={"User-Agent": "SmartTripPlanner/4.0"},
            timeout=4,
        )
        data = resp.json()
        if data:
            return float(data[0]["lat"]), float(data[0]["lon"])
    except Exception:
        pass
    return None


def fetch_verified_places(destination: str, limit: int = 18) -> dict:
    """
    Fetch real nearby attractions, temples, viewpoints, and food spots from Overpass API.
    Returns {"coords": (lat, lon) | None, "places": [{"name", "category", "lat", "lon"}]}.
    """
    coords = geocode_india(destination)
    if not coords:
        return {"coords": None, "places": []}

    lat, lon = coords
    if os.getenv("DISABLE_EXTERNAL_GEO", "").lower() == "true":
        return {"coords": coords, "places": []}

    query = f"""
    [out:json][timeout:8];
    (
      nwr["tourism"~"attraction|viewpoint|museum|artwork"](around:10000,{lat},{lon});
      nwr["historic"](around:10000,{lat},{lon});
      nwr["natural"~"waterfall|peak|beach"](around:12000,{lat},{lon});
      node["amenity"~"place_of_worship|restaurant|cafe"](around:6000,{lat},{lon});
    );
    out center {limit * 2};
    """

    places = []
    seen = set()
    overpass_endpoints = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
    ]
    for endpoint in overpass_endpoints:
        try:
            resp = requests.post(
                endpoint,
                data={"data": query},
                headers={"User-Agent": "SmartTripPlanner/4.0"},
                timeout=8,
            )
            elements = resp.json().get("elements", [])
            for el in elements:
                tags = el.get("tags") or {}
                name = (tags.get("name:en") or tags.get("name") or "").strip()
                if not name or name.lower() in seen:
                    continue
                elat = el.get("lat") or (el.get("center") or {}).get("lat")
                elon = el.get("lon") or (el.get("center") or {}).get("lon")
                if elat is None or elon is None:
                    continue
                seen.add(name.lower())
                cat = (
                    tags.get("tourism")
                    or tags.get("historic")
                    or tags.get("natural")
                    or tags.get("amenity")
                    or "landmark"
                ).replace("_", " ").title()
                places.append({
                    "name": name,
                    "category": cat,
                    "lat": round(float(elat), 5),
                    "lon": round(float(elon), 5),
                })
                if len(places) >= limit:
                    break
            if places:
                break
        except Exception as e:
            print(f"[Places] Overpass lookup ({endpoint}) skipped for {destination}: {e}")

    return {"coords": coords, "places": places}


def enrich_itinerary_with_routes(
    itinerary: dict,
    geo_data: dict,
) -> dict:
    """
    Attach verified Overpass coordinates and stop-to-stop travel distances/times
    to every day in daily_plan for map polyline rendering.
    """
    coords = geo_data.get("coords")
    verified_places = geo_data.get("places") or []

    if coords:
        itinerary.setdefault("latitude", coords[0])
        itinerary.setdefault("longitude", coords[1])

    base_lat = itinerary.get("latitude") or (coords[0] if coords else 20.5937)
    base_lon = itinerary.get("longitude") or (coords[1] if coords else 78.9629)

    place_lookup = {p["name"].lower(): p for p in verified_places}
    daily_plan = itinerary.get("daily_plan") or []

    for day_idx, day in enumerate(daily_plan):
        activities = day.get("activities") or []
        stops = []
        for act_idx, act in enumerate(activities):
            loc_name = (act.get("location") or act.get("activity") or "").strip()
            matched = None
            for pname, pdata in place_lookup.items():
                if pname in loc_name.lower() or loc_name.lower() in pname:
                    matched = pdata
                    break

            if matched:
                slat, slon = matched["lat"], matched["lon"]
                is_verified = True
            else:
                # Deterministic small cluster offset around destination center
                angle = (day_idx * 2.1 + act_idx * 0.9)
                radius_deg = 0.012 + (act_idx * 0.006)
                slat = round(base_lat + radius_deg * math.cos(angle), 5)
                slon = round(base_lon + radius_deg * math.sin(angle), 5)
                is_verified = False

            stop_entry = {
                "order": act_idx + 1,
                "name": act.get("location") or act.get("activity", f"Stop {act_idx + 1}"),
                "time": act.get("time", ""),
                "lat": slat,
                "lon": slon,
                "verified_osm": is_verified,
            }
            if stops:
                prev = stops[-1]
                km = haversine_km(prev["lat"], prev["lon"], slat, slon)
                mins = max(3, int(round((km / 28.0) * 60)))
                stop_entry["distance_from_prev_km"] = km
                stop_entry["travel_time_min"] = mins
            else:
                stop_entry["distance_from_prev_km"] = 0.0
                stop_entry["travel_time_min"] = 0

            stops.append(stop_entry)

        day["route_stops"] = stops
        day["total_route_km"] = round(sum(s["distance_from_prev_km"] for s in stops), 2)

    itinerary["verified_places_count"] = len(verified_places)
    itinerary["verified_places"] = verified_places[:12]
    return itinerary
