"""
Dashboard routes — aggregated statistics and analytics data.
All metrics, monthly activity, and sustainability breakdowns are computed
directly from the authenticated user's trips in the database.
"""

from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from models.stats import (
    DashboardStats,
    DashboardActivity,
    StatItem,
    ActivityDataPoint,
    SustainabilityItem,
)
from auth.utils import get_current_user
from database.connection import get_db
from database.models import TripDB

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

MONTH_ORDER = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]


def _extract_month_abbrev(trip: TripDB) -> str:
    """Resolve a 3-letter month name from trip.date or fall back to created_at."""
    raw = (trip.date or "").strip()
    if raw:
        # Handle ISO dates like "2026-10-15"
        for fmt in ("%Y-%m-%d", "%Y-%m", "%b %Y", "%B %Y", "%b %d, %Y", "%d %b %Y"):
            try:
                return datetime.strptime(raw, fmt).strftime("%b")
            except ValueError:
                pass
        # Handle substrings like "Dec 2025" or "October"
        lowered = raw.lower()
        for m in MONTH_ORDER:
            if m.lower() in lowered:
                return m

    if trip.created_at:
        return trip.created_at.strftime("%b")
    return datetime.now().strftime("%b")


def _compute_sustainability_breakdown(user_trips: list[TripDB]) -> list[SustainabilityItem]:
    """
    Derive category sustainability shares directly from the user's trips
    (tags, activities, and eco scores). Returns 0% for all categories when
    the user has no trips.
    """
    if not user_trips:
        return [
            SustainabilityItem(name="Transport", value=0, color="#22c55e"),
            SustainabilityItem(name="Accommodation", value=0, color="#3b82f6"),
            SustainabilityItem(name="Activities", value=0, color="#a855f7"),
            SustainabilityItem(name="Food", value=0, color="#f59e0b"),
        ]

    scores = {"transport": 0.0, "accommodation": 0.0, "activities": 0.0, "food": 0.0}

    for trip in user_trips:
        eco_weight = max(trip.eco_score or 50, 10) / 100.0
        tags_text = " ".join(trip.tags or []).lower()
        acts_list = trip.activities or []
        acts_text = " ".join(acts_list).lower()
        combined = f"{tags_text} {acts_text} {(trip.destination or '').lower()}"

        # Base credit per trip plus keyword/activity contributions
        scores["transport"] += 1.0 * eco_weight
        scores["accommodation"] += 1.0 * eco_weight
        scores["activities"] += (0.8 + min(len(acts_list), 6) * 0.25) * eco_weight
        scores["food"] += 0.8 * eco_weight

        if any(k in combined for k in ("train", "rail", "bus", "road", "cycling", "trek", "walk", "boat", "ferry")):
            scores["transport"] += 1.2 * eco_weight
        if any(k in combined for k in ("homestay", "eco", "nature", "wellness", "backwaters", "hills", "mountain", "beach")):
            scores["accommodation"] += 1.1 * eco_weight
        if any(k in combined for k in ("food", "culinary", "market", "bazaar", "spice", "tea", "aarti", "culture", "heritage")):
            scores["food"] += 1.0 * eco_weight

    total_score = sum(scores.values()) or 1.0
    t_pct = round((scores["transport"] / total_score) * 100)
    a_pct = round((scores["accommodation"] / total_score) * 100)
    act_pct = round((scores["activities"] / total_score) * 100)
    f_pct = max(0, 100 - (t_pct + a_pct + act_pct))

    return [
        SustainabilityItem(name="Transport", value=t_pct, color="#22c55e"),
        SustainabilityItem(name="Accommodation", value=a_pct, color="#3b82f6"),
        SustainabilityItem(name="Activities", value=act_pct, color="#a855f7"),
        SustainabilityItem(name="Food", value=f_pct, color="#f59e0b"),
    ]


# ── GET /api/dashboard/stats ──────────────────────────────────────────────────

@router.get(
    "/stats",
    response_model=DashboardStats,
    summary="Get dashboard statistics",
    responses={
        200: {"description": "Dashboard stats returned"},
    },
)
def get_dashboard_stats(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return aggregated dashboard statistics for the authenticated user.
    Computes all values and labels directly from the user's trips in the database.
    """
    user_trips = db.query(TripDB).filter(TripDB.user_id == current_user["id"]).all()

    total_trips = len(user_trips)
    unique_destinations = len(set(t.destination for t in user_trips))
    unique_states = len(set(t.state for t in user_trips if t.state))
    completed_count = sum(1 for t in user_trips if t.status == "completed")
    avg_eco = (
        round(sum(t.eco_score for t in user_trips) / total_trips)
        if total_trips > 0
        else 0
    )
    # Estimated CO2 saved: eco_score × 0.025 tonnes per trip
    co2_saved = round(sum(t.eco_score * 0.025 for t in user_trips), 1)

    eco_label = (
        "No data" if total_trips == 0 else
        "Excellent" if avg_eco >= 85 else
        "Good" if avg_eco >= 70 else
        "Moderate"
    )

    stats_cards = [
        StatItem(
            label="Total Trips",
            value=str(total_trips),
            change=f"{completed_count} completed" if total_trips > 0 else "No trips yet",
            trend="up" if total_trips > 0 else "neutral",
        ),
        StatItem(
            label="Destinations",
            value=str(unique_destinations),
            change=(
                f"{unique_states} states" if unique_states > 0
                else ("Saved places" if unique_destinations > 0 else "None yet")
            ),
            trend="up" if unique_destinations > 0 else "neutral",
        ),
        StatItem(
            label="CO₂ Saved",
            value=f"{co2_saved}t",
            change="Est. vs car" if co2_saved > 0 else "No data",
            trend="up" if co2_saved > 0 else "neutral",
        ),
        StatItem(
            label="Eco Score",
            value=str(avg_eco),
            change=eco_label,
            trend="up" if avg_eco >= 70 else "neutral",
        ),
    ]

    return DashboardStats(
        total_trips=total_trips,
        total_destinations=unique_destinations,
        co2_saved=co2_saved,
        eco_score=avg_eco,
        stats_cards=stats_cards,
    )


# ── GET /api/dashboard/activity ───────────────────────────────────────────────

@router.get(
    "/activity",
    response_model=DashboardActivity,
    summary="Get monthly activity and sustainability data",
    responses={
        200: {"description": "Activity and sustainability data returned"},
    },
)
def get_dashboard_activity(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Compute monthly trip activity and sustainability breakdown directly from
    the user's live TripDB records so additions, edits, and deletions stay
    automatically in sync.
    """
    user_trips = db.query(TripDB).filter(TripDB.user_id == current_user["id"]).all()

    monthly_buckets: dict[str, list[int]] = {m: [] for m in MONTH_ORDER}
    for trip in user_trips:
        month = _extract_month_abbrev(trip)
        if month in monthly_buckets:
            monthly_buckets[month].append(trip.eco_score or 0)

    activity = [
        ActivityDataPoint(
            month=m,
            trips=len(monthly_buckets[m]),
            eco=round(sum(monthly_buckets[m]) / len(monthly_buckets[m])) if monthly_buckets[m] else 0,
        )
        for m in MONTH_ORDER
    ]

    sustainability = _compute_sustainability_breakdown(user_trips)

    return DashboardActivity(
        activity=activity,
        sustainability=sustainability,
    )
