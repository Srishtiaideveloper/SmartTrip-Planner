"""
SQLAlchemy ORM models for PostgreSQL database tables.
Defines the schema for users, trips, and activity_logs tables.
"""

from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, Float, DateTime,
    ForeignKey, ARRAY, Text, Enum as SAEnum
)
from sqlalchemy.orm import relationship

from database.connection import Base


# ── User Table ─────────────────────────────────────────────────────────────────
class UserDB(Base):
    """
    Represents the 'users' table in PostgreSQL.
    Stores registered user accounts.
    """
    __tablename__ = "users"

    id             = Column(String, primary_key=True, index=True)
    name           = Column(String(100), nullable=False)
    email          = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(Text, nullable=False)
    created_at     = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    # Relationship: one user → many trips
    trips = relationship("TripDB", back_populates="user", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLogDB", back_populates="user", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "hashed_password": self.hashed_password,
        }


# ── Trip Table ─────────────────────────────────────────────────────────────────
class TripDB(Base):
    """
    Represents the 'trips' table in PostgreSQL.
    Stores all user travel plans.
    """
    __tablename__ = "trips"

    id          = Column(String, primary_key=True, index=True)
    destination = Column(String(200), nullable=False)
    duration    = Column(String(100), nullable=False)
    budget      = Column(String(100), nullable=False)
    eco_score   = Column(Integer, nullable=False)
    status      = Column(
        SAEnum("planning", "confirmed", "completed", "cancelled", name="trip_status"),
        nullable=False,
        default="planning"
    )
    date        = Column(String(50), nullable=False)
    tags        = Column(ARRAY(Text), default=[])
    activities  = Column(ARRAY(Text), default=[])
    image       = Column(String(10), default="🌍")
    state       = Column(String(100), nullable=True)
    rating      = Column(Integer, nullable=True)
    user_id     = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at  = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at  = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationship: many trips → one user
    user = relationship("UserDB", back_populates="trips")

    def to_dict(self):
        return {
            "id": self.id,
            "destination": self.destination,
            "duration": self.duration,
            "budget": self.budget,
            "eco_score": self.eco_score,
            "status": self.status,
            "date": self.date,
            "tags": self.tags or [],
            "activities": self.activities or [],
            "image": self.image,
            "state": self.state or "",
            "rating": self.rating or 0,
            "user_id": self.user_id,
        }


# ── ActivityLog Table ──────────────────────────────────────────────────────────
class ActivityLogDB(Base):
    """
    Represents the 'activity_logs' table in PostgreSQL.
    Stores monthly activity data for dashboard charts.
    """
    __tablename__ = "activity_logs"

    id      = Column(Integer, primary_key=True, autoincrement=True)
    month   = Column(String(10), nullable=False)
    trips   = Column(Integer, default=0)
    eco     = Column(Integer, default=0)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    user = relationship("UserDB", back_populates="activity_logs")

    def to_dict(self):
        return {
            "month": self.month,
            "trips": self.trips,
            "eco": self.eco,
        }
