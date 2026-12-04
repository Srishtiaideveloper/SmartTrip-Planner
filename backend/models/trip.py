"""
Pydantic models for Trip data.
Handles trip creation, updates, and API responses.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class TripStatus(str, Enum):
    """Allowed trip status values."""
    planning = "planning"
    confirmed = "confirmed"
    completed = "completed"
    cancelled = "cancelled"


class TripCreate(BaseModel):
    """Schema for creating a new trip."""
    destination: str = Field(..., min_length=2, max_length=200, examples=["Manali, Himachal Pradesh"])
    duration: str = Field(..., examples=["5 days"])
    budget: str = Field(..., examples=["₹15,000"])
    eco_score: int = Field(..., ge=0, le=100, examples=[92])
    status: TripStatus = Field(default=TripStatus.planning, examples=["planning"])
    date: str = Field(..., examples=["Jun 2026"])
    tags: List[str] = Field(default=[], examples=[["Mountains", "Adventure"]])
    activities: List[str] = Field(default=[], examples=[["Rohtang Pass Trek", "Solang Valley"]])
    image: str = Field(default="🌍", examples=["🏔️"])
    state: str = Field(default="", examples=["Himachal Pradesh"])
    rating: int = Field(default=0, ge=0, le=5, examples=[4])
    notes: str = Field(default="", max_length=2000, examples=["Carry warm jacket"])


class TripUpdate(BaseModel):
    """Schema for updating an existing trip. All fields optional."""
    destination: Optional[str] = Field(None, min_length=2, max_length=200)
    duration: Optional[str] = None
    budget: Optional[str] = None
    eco_score: Optional[int] = Field(None, ge=0, le=100)
    status: Optional[TripStatus] = None
    date: Optional[str] = None
    tags: Optional[List[str]] = None
    activities: Optional[List[str]] = None
    image: Optional[str] = None
    state: Optional[str] = None
    rating: Optional[int] = Field(None, ge=0, le=5)
    notes: Optional[str] = Field(None, max_length=2000)


class TripResponse(BaseModel):
    """Schema for trip data returned in API responses."""
    id: str
    destination: str
    duration: str
    budget: str
    eco_score: int
    status: TripStatus
    date: str
    tags: List[str]
    activities: List[str]
    image: str
    state: str
    rating: int
    notes: str = ""
    user_id: str

    class Config:
        json_schema_extra = {
            "example": {
                "id": "trip-001",
                "destination": "Manali, Himachal Pradesh",
                "duration": "5 days",
                "budget": "₹15,000",
                "eco_score": 92,
                "status": "completed",
                "date": "Dec 2025",
                "tags": ["Mountains", "Adventure"],
                "activities": ["Rohtang Pass Trek", "Solang Valley"],
                "image": "🏔️",
                "state": "Himachal Pradesh",
                "rating": 5,
                "user_id": "user-001",
            }
        }
