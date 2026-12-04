"""
AI routes — endpoints for AI-powered features.
Uses Google Gemini to generate sustainable travel itineraries.
"""

from fastapi import APIRouter, HTTPException, Depends, Request, status
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session

from auth.utils import get_current_user
from database.connection import get_db
from middleware import limiter
from services.ai_service import generate_itinerary


router = APIRouter(prefix="/api/ai", tags=["AI"])


# ── Request / Response Models ─────────────────────────────────────────────────

class ItineraryRequest(BaseModel):
    """Input schema for AI itinerary generation."""
    destination: str = Field(..., min_length=2, max_length=100, description="Travel destination in India")
    duration: int = Field(..., ge=1, le=14, description="Trip duration in days (1-14)")
    budget: int = Field(..., ge=1000, le=500000, description="Total budget in INR")
    travel_style: str = Field(
        default="Balanced",
        description="One of: Adventure, Cultural, Relaxation, Family, Balanced",
    )
    eco_focus: bool = Field(default=True, description="Prioritize eco-friendly options")
    preferences: Optional[str] = Field(
        default="",
        max_length=500,
        description="Additional traveler preferences",
    )


class ItineraryResponse(BaseModel):
    """Wrapper for the AI-generated itinerary."""
    success: bool
    itinerary: dict
    ai_model: str = "gemini-3.6-flash"


# ── POST /api/ai/generate-itinerary ──────────────────────────────────────────

@router.post(
    "/generate-itinerary",
    response_model=ItineraryResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate AI-powered travel itinerary",
    responses={
        200: {"description": "Itinerary generated successfully"},
        401: {"description": "Authentication required"},
        422: {"description": "Invalid input"},
        429: {"description": "Rate limit exceeded"},
        500: {"description": "AI service error"},
    },
)
@limiter.limit("10/minute")
async def create_itinerary(
    request: Request,
    payload: ItineraryRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Generate a detailed, sustainable travel itinerary using Google Gemini AI.

    - Requires JWT authentication.
    - Rate limited: 10 requests per minute per IP.
    - Input validated with Pydantic.
    - Returns structured JSON with day-by-day plan, costs, and eco tips.
    """
    try:
        itinerary = await generate_itinerary(
            destination=payload.destination,
            duration=payload.duration,
            budget=payload.budget,
            travel_style=payload.travel_style,
            eco_focus=payload.eco_focus,
            preferences=payload.preferences or "",
        )

        # Extract provider info before returning
        ai_provider = itinerary.pop("_ai_provider", "Multi-Model Fallback")

        return ItineraryResponse(
            success=True,
            itinerary=itinerary,
            ai_model=ai_provider,
        )

    except Exception as e:
        error_msg = str(e)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI generation failed: {error_msg}",
        )
