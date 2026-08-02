"""
Database connection setup for PostgreSQL via Supabase.
Uses SQLAlchemy 2.0 with psycopg2 driver.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from config import DATABASE_URL


from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from config import DATABASE_URL


def get_engine():
    """
    Creates SQLAlchemy database engine.
    Attempts PostgreSQL (Supabase) connection first.
    If PostgreSQL is offline/unreachable, gracefully falls back to local SQLite database.
    """
    if "sqlite" in DATABASE_URL:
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
        print("[OK] Connected to PostgreSQL (Supabase)")
        return pg_engine
    except Exception as e:
        print(f"[!] PostgreSQL connection failed ({type(e).__name__}). Falling back to SQLite database.")
        try:
            sqlite_url = "sqlite:////tmp/smarttrip.db"
            return create_engine(sqlite_url, connect_args={"check_same_thread": False})
        except Exception:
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
