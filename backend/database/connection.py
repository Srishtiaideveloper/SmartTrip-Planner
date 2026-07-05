"""
Database connection setup for PostgreSQL via Supabase.
Uses SQLAlchemy 2.0 with psycopg2 driver.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from config import DATABASE_URL


# ── Engine ─────────────────────────────────────────────────────────────────────
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,       # Detect broken connections before use
    pool_size=5,              # Keep 5 persistent connections
    max_overflow=10,          # Allow up to 10 extra on demand
    echo=False,               # Set True to log SQL queries (debug)
)

# ── Session Factory ────────────────────────────────────────────────────────────
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# ── Base Class for ORM Models ──────────────────────────────────────────────────
class Base(DeclarativeBase):
    pass


# ── Dependency — FastAPI db session ───────────────────────────────────────────
def get_db():
    """
    FastAPI dependency that yields a database session per request.
    Automatically closes the session when the request is complete.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
