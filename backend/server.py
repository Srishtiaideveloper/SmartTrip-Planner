"""
SmartTrip Planner — FastAPI Backend Server

Main application entry point. Configures CORS, rate limiting, registers route modules,
initializes PostgreSQL (Supabase) on startup, and provides global exception handlers.

Run with:
    uvicorn server:app --reload --port 8000
"""

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from config import FRONTEND_ORIGIN, IS_PRODUCTION
from routes import auth_routes, trip_routes, dashboard_routes, ai_routes
from database import connection as db_conn
from database.connection import SessionLocal
from data.store import create_tables, seed_database
from middleware import limiter
from services import ai_service


# ── App Initialization ────────────────────────────────────────────────────────

app = FastAPI(
    title="SmartTrip Planner API",
    description=(
        "Backend API for the SmartTrip Planner — an AI-powered sustainable travel planning platform. "
        "Powered by FastAPI + PostgreSQL (Supabase). Features JWT auth, Google OAuth, and rate limiting."
    ),
    version="4.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)


# ── Rate Limiting ─────────────────────────────────────────────────────────────

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ── Startup Event — Database Init ─────────────────────────────────────────────

@app.on_event("startup")
def startup_event():
    """
    Runs once when the server starts.
    Creates all PostgreSQL/SQLite tables and seeds default data if empty.
    """
    print("[*] Starting SmartTrip Planner API v4.0.0 ...")
    try:
        print("[*] Connecting to Database...")
        create_tables()
        print("[OK] Tables ready.")
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    except Exception as e:
        print(f"[!] Startup DB warning: {e}. Server continuing...")

    print("[OK] Rate limiting active (5 req/min on auth, 10 req/min on AI endpoints)")
    print("[OK] SmartTrip Planner API is live!")


# ── CORS Middleware ───────────────────────────────────────────────────────────
# Supports comma-separated FRONTEND_ORIGIN for multiple production domains
_cors_origins = [o.strip() for o in FRONTEND_ORIGIN.split(",") if o.strip()]
_cors_origins += [
    "https://smart-trip-planner-gkf3.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
# Deduplicate
_cors_origins = list(set(_cors_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global Exception Handlers ────────────────────────────────────────────────

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return 400 with readable validation error messages."""
    errors = []
    for error in exc.errors():
        field = " → ".join(str(loc) for loc in error["loc"])
        errors.append({"field": field, "message": error["msg"]})
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "detail": "Validation error",
            "errors": errors,
        },
    )


@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    """Custom 404 response."""
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content={"detail": "The requested resource was not found"},
    )


@app.exception_handler(500)
async def internal_error_handler(request: Request, exc):
    """Custom 500 response with CORS header preservation and server logging."""
    print(f"[500] {request.method} {request.url.path}: {type(exc).__name__}: {exc}")
    headers = {}
    origin = request.headers.get("origin")
    if origin and origin in _cors_origins:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again later."},
        headers=headers,
    )


# ── Register Route Modules ───────────────────────────────────────────────────

app.include_router(auth_routes.router)
app.include_router(trip_routes.router)
app.include_router(dashboard_routes.router)
app.include_router(ai_routes.router)


# ── Health Check ──────────────────────────────────────────────────────────────

@app.get(
    "/api/health",
    tags=["Health"],
    summary="Health check endpoint",
    responses={200: {"description": "Server is running"}},
)
def health_check():
    """Return accurate server health status, active database backend, and AI model config."""
    health = {
        "status": "healthy" if db_conn.IS_PERSISTENT_DB else "degraded",
        "service": "SmartTrip Planner API",
        "version": "4.0.0",
        "database": db_conn.DB_BACKEND,
        "persistent_storage": db_conn.IS_PERSISTENT_DB,
        "ai": {
            "provider": "Google Gemini",
            "model": ai_service.GEMINI_MODELS[0],
            "fallback_models": ai_service.GEMINI_MODELS[1:],
            "gemini_configured": ai_service.GEMINI_AVAILABLE,
            "last_status": ai_service.LAST_GEMINI_STATUS,
            "cache_entries": len(ai_service.ITINERARY_CACHE),
            "feature": "Sustainable itinerary generation",
        },
        "security": {
            "auth": "JWT + bcrypt",
            "oauth": "Google",
            "rate_limiting": "5/min on auth, 10/min on AI",
        },
    }
    if not db_conn.IS_PERSISTENT_DB:
        health["warning"] = (
            "PostgreSQL is unreachable; running on temporary SQLite storage. "
            "Data will reset on server restart."
        )
        if db_conn.DB_CONNECTION_ERROR:
            health["database_error"] = db_conn.DB_CONNECTION_ERROR
        if IS_PRODUCTION:
            return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content=health)
    return health


# ── Root Redirect ─────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"], include_in_schema=False)
def root():
    """Root endpoint — redirects to API docs."""
    return {
        "message": "Welcome to SmartTrip Planner API",
        "docs": "/docs",
        "health": "/api/health",
    }
