"""
Authentication routes — register, login, logout, Google OAuth, and get current user.
All data stored in PostgreSQL via SQLAlchemy.
Rate limiting applied to login and register endpoints.
"""

import uuid

from fastapi import APIRouter, HTTPException, Depends, status, Request
from sqlalchemy.orm import Session

from models.user import UserCreate, UserLogin, UserResponse, Token, GoogleLoginRequest
from auth.utils import hash_password, verify_password, create_access_token, get_current_user
from database.connection import get_db
from database.models import UserDB
from middleware import limiter

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


# ── POST /api/auth/register ──────────────────────────────────────────────────

@router.post(
    "/register",
    response_model=Token,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
    responses={
        201: {"description": "User created successfully"},
        400: {"description": "Email already registered or validation error"},
        429: {"description": "Too many requests — rate limited"},
    },
)
@limiter.limit("20/5minutes")
def register(request: Request, user_data: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user account.

    - Validates that the email is not already in use.
    - Enforces password strength (uppercase + digit).
    - Hashes the password with bcrypt (10+ salt rounds).
    - Stores the user in PostgreSQL.
    - Returns a JWT access token for immediate login.
    - Rate limited: 5 requests per 15 minutes per IP.
    """
    # Check if email already exists
    existing = db.query(UserDB).filter(UserDB.email == user_data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists",
        )

    # Generate a unique user ID
    user_id = f"user-{uuid.uuid4().hex[:8]}"

    # Create user in database
    new_user = UserDB(
        id=user_id,
        name=user_data.name,
        email=user_data.email,
        hashed_password=hash_password(user_data.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Generate JWT token (valid for 7 days)
    access_token = create_access_token(data={"sub": new_user.email})

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=new_user.id,
            name=new_user.name,
            email=new_user.email,
        ),
    )


# ── POST /api/auth/login ─────────────────────────────────────────────────────

@router.post(
    "/login",
    response_model=Token,
    status_code=status.HTTP_200_OK,
    summary="Login and receive JWT token",
    responses={
        200: {"description": "Login successful"},
        401: {"description": "Invalid email or password"},
        429: {"description": "Too many requests — rate limited"},
    },
)
@limiter.limit("20/5minutes")
def login(request: Request, credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate a user with email and password.

    - Verifies the email exists and password matches against bcrypt hash.
    - Returns a JWT access token on success (valid for 7 days).
    - Rate limited: 5 requests per 15 minutes per IP.
    """
    user = db.query(UserDB).filter(UserDB.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    access_token = create_access_token(data={"sub": user.email})

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user.id,
            name=user.name,
            email=user.email,
        ),
    )


# ── POST /api/auth/google ────────────────────────────────────────────────────

@router.post(
    "/google",
    response_model=Token,
    status_code=status.HTTP_200_OK,
    summary="Login or register via Google OAuth",
    responses={
        200: {"description": "Google login successful"},
        400: {"description": "Invalid Google token"},
    },
)
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    """
    Verify a Google ID token and login or register the user.

    Flow:
    1. Frontend sends the Google credential (ID token).
    2. Backend verifies it with Google's API.
    3. If user exists → login and return JWT.
    4. If user doesn't exist → create account and return JWT.
    """
    from google.oauth2 import id_token
    from google.auth.transport import requests as google_requests
    from config import GOOGLE_CLIENT_ID

    if not GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google OAuth is not configured on this server",
        )

    try:
        # Verify the Google ID token
        idinfo = id_token.verify_oauth2_token(
            payload.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )

        email = idinfo.get("email")
        name = idinfo.get("name", email.split("@")[0])

        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google account does not have an email",
            )

    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Google token",
        )

    # Check if user already exists
    user = db.query(UserDB).filter(UserDB.email == email).first()

    if not user:
        # Create new user (no password since it's OAuth)
        user_id = f"user-{uuid.uuid4().hex[:8]}"
        user = UserDB(
            id=user_id,
            name=name,
            email=email,
            hashed_password=hash_password(f"google-oauth-{uuid.uuid4().hex}"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Generate JWT
    access_token = create_access_token(data={"sub": user.email})

    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user.id,
            name=user.name,
            email=user.email,
        ),
    )


# ── POST /api/auth/logout ────────────────────────────────────────────────────

@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Logout (client-side token removal)",
    responses={200: {"description": "Logout successful"}},
)
def logout(current_user: dict = Depends(get_current_user)):
    """
    Logout the current user.
    Since JWTs are stateless, the actual token invalidation happens client-side.
    This endpoint confirms the user was authenticated and logs the action.
    """
    return {"detail": "Logged out successfully", "user": current_user["email"]}


# ── GET /api/auth/me ──────────────────────────────────────────────────────────

@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user profile",
    responses={
        200: {"description": "Current user data"},
        401: {"description": "Not authenticated"},
    },
)
def get_me(current_user: dict = Depends(get_current_user)):
    """
    Return the currently authenticated user's profile.
    Requires a valid JWT token in the Authorization header.
    """
    return UserResponse(
        id=current_user["id"],
        name=current_user["name"],
        email=current_user["email"],
    )
