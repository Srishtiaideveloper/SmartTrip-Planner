"""
Application configuration loaded from environment variables.
Uses python-dotenv to read from .env file.
"""

import os
import secrets
from dotenv import load_dotenv

load_dotenv()

# ── Environment ───────────────────────────────────────────────────────────────
IS_PRODUCTION = bool(
    os.getenv("RENDER") or os.getenv("ENVIRONMENT", "").lower() == "production"
)
SEED_DEMO_DATA = os.getenv("SEED_DEMO_DATA", "false").lower() == "true"
REQUIRE_PERSISTENT_DB = os.getenv("REQUIRE_PERSISTENT_DB", "false").lower() == "true"

# ── JWT Settings ──────────────────────────────────────────────────────────────
_raw_secret = os.getenv("SECRET_KEY", "").strip()
_PLACEHOLDER_SECRETS = {
    "",
    "your-secret-key-change-this",
    "fallback-secret-key-change-this",
}
if _raw_secret in _PLACEHOLDER_SECRETS:
    # Never fall back to a publicly committed static string; generate an ephemeral
    # CSPRNG secret and warn loudly so deployers set SECRET_KEY on Render.
    SECRET_KEY = secrets.token_hex(32)
    print(
        "[SECURITY WARNING] SECRET_KEY is not set (or uses a placeholder). "
        "Generated an ephemeral key for this process — set SECRET_KEY in environment variables!"
    )
else:
    SECRET_KEY = _raw_secret

ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "10080"))  # 7 days

# ── CORS Settings ─────────────────────────────────────────────────────────────
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

# ── Server Settings ───────────────────────────────────────────────────────────
PORT = int(os.getenv("PORT", "8000"))

# ── Google OAuth ──────────────────────────────────────────────────────────────
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID") or "334229874026-v7d7ri61ibvub3tievkqtkqdnmcj54e5.apps.googleusercontent.com"

# ── Google Gemini AI ──────────────────────────────────────────────────────────
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# ── PostgreSQL / Supabase ─────────────────────────────────────────────────────
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "postgres")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")

import urllib.parse

_encoded_password = urllib.parse.quote(DB_PASSWORD, safe="")
DATABASE_URL = os.getenv("DATABASE_URL") or (
    f"postgresql://{DB_USER}:{_encoded_password}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
)
