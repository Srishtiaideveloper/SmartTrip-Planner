"""
Pydantic models for User authentication.
Handles registration, login, and JWT token schemas.
Includes input validation with EmailStr and password strength rules.
"""

import re
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional


class UserCreate(BaseModel):
    """Schema for user registration request."""
    name: str = Field(..., min_length=2, max_length=100, examples=["Srishti Sharma"])
    email: EmailStr = Field(..., examples=["srishti@example.com"])
    password: str = Field(..., min_length=6, max_length=128, examples=["SecurePass1"])

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        """Enforce password strength: at least one uppercase letter and one digit."""
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[0-9]", v):
            raise ValueError("Password must contain at least one digit")
        return v


class UserLogin(BaseModel):
    """Schema for user login request."""
    email: EmailStr = Field(..., examples=["srishti@example.com"])
    password: str = Field(..., examples=["SecurePass1"])


class GoogleLoginRequest(BaseModel):
    """Schema for Google OAuth token verification."""
    credential: str = Field(..., description="Google ID token from frontend")


class UserResponse(BaseModel):
    """Schema for user data returned in responses (no password)."""
    id: str
    name: str
    email: str

    class Config:
        json_schema_extra = {
            "example": {
                "id": "user-001",
                "name": "Srishti Sharma",
                "email": "srishti@example.com",
            }
        }


class Token(BaseModel):
    """Schema for JWT token response."""
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
