"""
Dashboard routes — aggregated statistics and analytics data.
All data computed from PostgreSQL via SQLAlchemy.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from models.stats import DashboardStats, DashboardActivity, StatItem, ActivityDataPoint, SustainabilityItem
from auth.utils import get_current_user
from database.connection import get_db
from database.models import TripDB, ActivityLogDB

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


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
    Computes totals from the user's trips stored in PostgreSQL.
    """
    user_trips = db.query(TripDB).filter(TripDB.user_id == current_user["id"]).all()

    total_trips = len(user_trips)
    unique_destinations = len(set(t.destination for t in user_trips))
    avg_eco = (
        round(sum(t.eco_score for t in user_trips) / total_trips)
        if total_trips > 0
        else 0
    )
    # Simulated CO2 saved: eco_score × 0.025 tonnes per trip
    co2_saved = round(sum(t.eco_score * 0.025 for t in user_trips), 1)

    stats_cards = [
        StatItem(
            label="Total Trips",
            value=str(total_trips),
            change=f"+{min(total_trips * 8, 100)}%" if total_trips > 0 else "—",
            trend="up" if total_trips > 0 else "neutral",
        ),
        StatItem(
            label="Destinations",
            value=str(unique_destinations),
            change=f"+{min(unique_destinations * 5, 100)}%" if unique_destinations > 0 else "—",
            trend="up" if unique_destinations > 0 else "neutral",
        ),
        StatItem(
            label="CO₂ Saved",
            value=f"{co2_saved}t",
            change=f"+{round(co2_saved * 4)}%" if co2_saved > 0 else "—",
            trend="up" if co2_saved > 0 else "neutral",
        ),
        StatItem(
            label="Eco Score",
            value=str(avg_eco),
            change=f"+{max(avg_eco - 70, 0)}pt" if avg_eco > 70 else "—",
            trend="up" if avg_eco > 70 else "neutral",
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
    Return monthly trip activity data and sustainability breakdown
    for the dashboard charts.
    Activity data is fetched from the activity_logs table in PostgreSQL.
    """
    # Fetch activity logs for this user from PostgreSQL
    logs = (
        db.query(ActivityLogDB)
        .filter(ActivityLogDB.user_id == current_user["id"])
        .all()
    )

    if logs:
        activity = [ActivityDataPoint(**log.to_dict()) for log in logs]
    else:
        # Generate default monthly data for new users so charts always render
        months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        user_trips = db.query(TripDB).filter(TripDB.user_id == current_user["id"]).all()
        total = len(user_trips)
        avg_eco = round(sum(t.eco_score for t in user_trips) / total) if total > 0 else 0
        activity = [
            ActivityDataPoint(month=m, trips=(total if i == len(months) - 1 else 0), eco=(avg_eco if total > 0 else 70))
            for i, m in enumerate(months)
        ]

    # Sustainability breakdown (static ratios, representative of eco travel)
    sustainability = [
        SustainabilityItem(name="Transport",      value=35, color="#22c55e"),
        SustainabilityItem(name="Accommodation",  value=25, color="#3b82f6"),
        SustainabilityItem(name="Activities",     value=20, color="#a855f7"),
        SustainabilityItem(name="Food",           value=20, color="#f59e0b"),
    ]

    return DashboardActivity(
        activity=activity,
        sustainability=sustainability,
    )
