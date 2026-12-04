"""
Database seeding — creates tables and inserts default data
if the database is empty on first startup.
"""

import os
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from config import SEED_DEMO_DATA
from database.connection import engine, Base
from database.models import UserDB, TripDB, ActivityLogDB
from auth.utils import hash_password


# ── Create All Tables ──────────────────────────────────────────────────────────
def create_tables():
    """Create all PostgreSQL tables defined in ORM models (if not exist) and ensure schema compatibility."""
    Base.metadata.create_all(bind=engine)
    try:
        inspector = inspect(engine)
        if inspector.has_table("trips"):
            existing_cols = {col["name"] for col in inspector.get_columns("trips")}
            alter_statements = []
            if "state" not in existing_cols:
                alter_statements.append("ALTER TABLE trips ADD COLUMN state VARCHAR(100)")
            if "rating" not in existing_cols:
                alter_statements.append("ALTER TABLE trips ADD COLUMN rating INTEGER")
            if "notes" not in existing_cols:
                alter_statements.append("ALTER TABLE trips ADD COLUMN notes TEXT")

            if engine.dialect.name == "postgresql":
                with engine.begin() as conn:
                    rows = conn.execute(text(
                        "SELECT column_name, data_type FROM information_schema.columns "
                        "WHERE table_name = 'trips' AND column_name IN ('tags', 'activities')"
                    )).fetchall()
                    for col_name, data_type in rows:
                        if data_type == "ARRAY":
                            alter_statements.extend([
                                f"ALTER TABLE trips ALTER COLUMN {col_name} DROP DEFAULT",
                                f"ALTER TABLE trips ALTER COLUMN {col_name} TYPE jsonb USING COALESCE(to_jsonb({col_name}), '[]'::jsonb)",
                                f"ALTER TABLE trips ALTER COLUMN {col_name} SET DEFAULT '[]'::jsonb",
                            ])

            if alter_statements:
                with engine.begin() as conn:
                    for stmt in alter_statements:
                        conn.execute(text(stmt))
    except Exception as e:
        print(f"[!] Schema migration check warning: {e}")


# ── Seed Default Data ──────────────────────────────────────────────────────────
def seed_database(db: Session):
    """
    Optionally inserts demo seed data ONLY when SEED_DEMO_DATA=true is set
    and the database is empty. Never seeds default credentials in production.
    """
    if not SEED_DEMO_DATA:
        return

    # Skip if data already exists
    if db.query(UserDB).first():
        return

    demo_password = os.getenv("DEMO_USER_PASSWORD", "").strip()
    if not demo_password:
        print("[!] SEED_DEMO_DATA=true but DEMO_USER_PASSWORD is not set. Skipping demo user creation.")
        return

    # ── Seed User ──────────────────────────────────────────────────────────────
    seed_user = UserDB(
        id="user-001",
        name="Srishti",
        email="srishti@example.com",
        hashed_password=hash_password(demo_password),
    )
    db.add(seed_user)
    db.flush()  # Flush to get the user ID for FK references

    # ── Seed Trips ─────────────────────────────────────────────────────────────
    seed_trips = [
        TripDB(
            id="trip-001",
            destination="Manali, Himachal Pradesh",
            duration="5 days",
            budget="₹15,000",
            eco_score=92,
            status="completed",
            date="Dec 2025",
            tags=["Mountains", "Adventure"],
            activities=["Rohtang Pass Trek", "Solang Valley", "Old Manali Walk"],
            image="🏔️",
            state="Himachal Pradesh",
            rating=5,
            user_id="user-001",
        ),
        TripDB(
            id="trip-002",
            destination="Goa Beaches",
            duration="4 days",
            budget="₹12,000",
            eco_score=85,
            status="completed",
            date="Jan 2026",
            tags=["Beach", "Nightlife"],
            activities=["Beach Hopping", "Water Sports", "Night Markets"],
            image="🏖️",
            state="Goa",
            rating=4,
            user_id="user-001",
        ),
        TripDB(
            id="trip-003",
            destination="Jaipur, Rajasthan",
            duration="3 days",
            budget="₹10,000",
            eco_score=90,
            status="completed",
            date="Feb 2026",
            tags=["Heritage", "Culture"],
            activities=["Amber Fort", "Hawa Mahal", "Local Bazaar"],
            image="🏰",
            state="Rajasthan",
            rating=5,
            user_id="user-001",
        ),
        TripDB(
            id="trip-004",
            destination="Kerala Backwaters",
            duration="6 days",
            budget="₹18,000",
            eco_score=96,
            status="confirmed",
            date="Mar 2026",
            tags=["Nature", "Wellness"],
            activities=["Houseboat Stay", "Ayurveda Spa", "Tea Garden Visit"],
            image="🌴",
            state="Kerala",
            rating=5,
            user_id="user-001",
        ),
        TripDB(
            id="trip-005",
            destination="Varanasi, Uttar Pradesh",
            duration="4 days",
            budget="₹8,000",
            eco_score=94,
            status="completed",
            date="Oct 2025",
            tags=["Spiritual", "History"],
            activities=["Ganga Aarti", "Boat Ride", "Temple Walk"],
            image="🛕",
            state="Uttar Pradesh",
            rating=4,
            user_id="user-001",
        ),
        TripDB(
            id="trip-006",
            destination="Ladakh Road Trip",
            duration="10 days",
            budget="₹35,000",
            eco_score=88,
            status="planning",
            date="Jun 2026",
            tags=["Adventure", "Nature"],
            activities=["Pangong Lake", "Khardung La Pass", "Nubra Valley"],
            image="🏔️",
            state="Ladakh",
            rating=0,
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
