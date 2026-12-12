"""
Database connection setup for PostgreSQL via Supabase.
Uses SQLAlchemy 2.0 with psycopg2 driver.
"""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from config import DATABASE_URL, IS_PRODUCTION, REQUIRE_PERSISTENT_DB

DB_BACKEND = "Unknown"
IS_PERSISTENT_DB = False
DB_CONNECTION_ERROR = None


def get_engine():
    """
    Creates SQLAlchemy database engine.
    Attempts PostgreSQL (Supabase) connection first.
    If PostgreSQL is offline/unreachable, falls back to local SQLite and
    records the active engine state so /api/health reports it accurately.
    """
    global DB_BACKEND, IS_PERSISTENT_DB, DB_CONNECTION_ERROR

    if "sqlite" in DATABASE_URL:
        DB_BACKEND = "SQLite (configured)"
        IS_PERSISTENT_DB = False
        return create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

    try:
        pg_engine = create_engine(
            DATABASE_URL,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            echo=False,
            connect_args={"connect_timeout": 3}
        )
        with pg_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        DB_BACKEND = "PostgreSQL (Supabase)"
        IS_PERSISTENT_DB = True
        DB_CONNECTION_ERROR = None
        print("[OK] Connected to PostgreSQL (Supabase)")
        return pg_engine
    except Exception as e:
        DB_BACKEND = "SQLite (ephemeral fallback)"
        IS_PERSISTENT_DB = False
        DB_CONNECTION_ERROR = type(e).__name__
        if REQUIRE_PERSISTENT_DB:
            raise RuntimeError(
                f"PostgreSQL connection failed ({type(e).__name__}) and REQUIRE_PERSISTENT_DB=true"
            ) from e
        severity = "[CRITICAL]" if IS_PRODUCTION else "[!]"
        print(
            f"{severity} PostgreSQL connection failed ({type(e).__name__}). "
            "Falling back to temporary SQLite database — data will reset on container restart."
        )
        try:
            sqlite_url = "sqlite:////tmp/smarttrip.db"
            return create_engine(sqlite_url, connect_args={"check_same_thread": False})
        except Exception:
            DB_BACKEND = "SQLite (in-memory fallback)"
            return create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})


# ── Engine ─────────────────────────────────────────────────────────────────────
engine = get_engine()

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
