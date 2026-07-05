"""
Database seeding — creates tables and inserts default data
if the database is empty on first startup.
"""

from sqlalchemy.orm import Session

from database.connection import engine, Base
from database.models import UserDB, TripDB, ActivityLogDB
from auth.utils import hash_password


# ── Create All Tables ──────────────────────────────────────────────────────────
def create_tables():
    """Create all PostgreSQL tables defined in ORM models (if not exist)."""
    Base.metadata.create_all(bind=engine)


# ── Seed Default Data ──────────────────────────────────────────────────────────
def seed_database(db: Session):
    """
    Inserts seed data if the database is empty.
    Only runs on first startup — safe to call every time.
    """
    # Skip if data already exists
    if db.query(UserDB).first():
        return

    # ── Seed User ──────────────────────────────────────────────────────────────
    seed_user = UserDB(
        id="user-001",
        name="Srishti",
        email="srishti@example.com",
        hashed_password=hash_password("password123"),
    )
    db.add(seed_user)
    db.flush()  # Flush to get the user ID for FK references

    # ── Seed Trips ─────────────────────────────────────────────────────────────
    seed_trips = [
        TripDB(
            id="trip-001",
            destination="Bali, Indonesia",
            duration="7 days",
            budget="$1,200",
            eco_score=94,
            status="completed",
            date="Dec 2025",
            tags=["Beach", "Culture"],
            activities=["Temple Visits", "Snorkeling", "Rice Terrace Walk"],
            image="🏖️",
            user_id="user-001",
        ),
        TripDB(
            id="trip-002",
            destination="Swiss Alps, Switzerland",
            duration="5 days",
            budget="$2,800",
            eco_score=87,
            status="completed",
            date="Jan 2026",
            tags=["Mountains", "Adventure"],
            activities=["Skiing", "Hiking", "Cable Car Rides"],
            image="🏔️",
            user_id="user-001",
        ),
        TripDB(
            id="trip-003",
            destination="Kyoto, Japan",
            duration="10 days",
            budget="$3,500",
            eco_score=91,
            status="confirmed",
            date="Mar 2026",
            tags=["Culture", "History"],
            activities=["Temple Tours", "Tea Ceremony", "Geisha District"],
            image="⛩️",
            user_id="user-001",
        ),
        TripDB(
            id="trip-004",
            destination="Santorini, Greece",
            duration="6 days",
            budget="$2,100",
            eco_score=88,
            status="completed",
            date="Oct 2025",
            tags=["Island", "Romance"],
            activities=["Sunset Viewing", "Wine Tasting", "Boat Tours"],
            image="🌅",
            user_id="user-001",
        ),
        TripDB(
            id="trip-005",
            destination="Machu Picchu, Peru",
            duration="8 days",
            budget="$1,900",
            eco_score=96,
            status="completed",
            date="Aug 2025",
            tags=["History", "Nature"],
            activities=["Inca Trail Hike", "Archaeological Tours", "Cloud Forest"],
            image="🗿",
            user_id="user-001",
        ),
        TripDB(
            id="trip-006",
            destination="Iceland Ring Road",
            duration="12 days",
            budget="$4,200",
            eco_score=82,
            status="planning",
            date="Jun 2026",
            tags=["Adventure", "Nature"],
            activities=["Northern Lights", "Glacier Walking", "Hot Springs"],
            image="🌋",
            user_id="user-001",
        ),
    ]
    db.add_all(seed_trips)

    # ── Seed Activity Logs ─────────────────────────────────────────────────────
    months = [
        ("Jan", 2, 75), ("Feb", 1, 80), ("Mar", 3, 85), ("Apr", 2, 88),
        ("May", 4, 82), ("Jun", 3, 90), ("Jul", 5, 87), ("Aug", 2, 92),
        ("Sep", 3, 85), ("Oct", 4, 88), ("Nov", 2, 91), ("Dec", 3, 94),
    ]
    seed_logs = [
        ActivityLogDB(month=m, trips=t, eco=e, user_id="user-001")
        for m, t, e in months
    ]
    db.add_all(seed_logs)

    db.commit()
    print("[OK] Database seeded with default data.")
