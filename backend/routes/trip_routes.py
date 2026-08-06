"""
Trip routes — full CRUD operations on user trips.
All data stored persistently in PostgreSQL via SQLAlchemy.
"""

import uuid
from typing import Optional, List

from fastapi import APIRouter, HTTPException, Depends, status, Query
from sqlalchemy.orm import Session

from models.trip import TripCreate, TripUpdate, TripResponse
from auth.utils import get_current_user
from database.connection import get_db
from database.models import TripDB, ActivityLogDB

router = APIRouter(prefix="/api/trips", tags=["Trips"])


# ── GET /api/trips/search ────────────────────────────────────────────────────

@router.get(
    "/search",
    response_model=List[TripResponse],
    summary="Search trips by keyword",
    responses={200: {"description": "Matching trips"}},
)
def search_trips(
    q: str = Query(..., min_length=1, description="Search keyword"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Search trips by destination, tags, or activities (case-insensitive).
    Only returns trips belonging to the authenticated user.
    """
    keyword = q.lower()
    user_trips = db.query(TripDB).filter(TripDB.user_id == current_user["id"]).all()

    results = []
    for trip in user_trips:
        in_destination = keyword in trip.destination.lower()
        in_tags = any(keyword in tag.lower() for tag in (trip.tags or []))
        in_activities = any(keyword in act.lower() for act in (trip.activities or []))
        if in_destination or in_tags or in_activities:
            results.append(TripResponse(**trip.to_dict()))

    return results


# ── GET /api/trips ───────────────────────────────────────────────────────────

@router.get(
    "",
    response_model=List[TripResponse],
    summary="List all trips for the current user",
    responses={200: {"description": "List of trips"}},
)
def list_trips(
    status: Optional[str] = Query(None, description="Filter by status"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return all trips for the authenticated user.
    Optionally filter by trip status (planning, confirmed, completed, cancelled).
    """
    query = db.query(TripDB).filter(TripDB.user_id == current_user["id"])
    if status:
        query = query.filter(TripDB.status == status)
    trips = query.order_by(TripDB.created_at.desc()).all()
    return [TripResponse(**t.to_dict()) for t in trips]


# ── GET /api/trips/{trip_id} ─────────────────────────────────────────────────

@router.get(
    "/{trip_id}",
    response_model=TripResponse,
    summary="Get a single trip by ID",
    responses={
        200: {"description": "Trip found"},
        404: {"description": "Trip not found"},
    },
)
def get_trip(
    trip_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return a single trip by its ID.
    Only accessible if the trip belongs to the authenticated user.
    """
    trip = (
        db.query(TripDB)
        .filter(TripDB.id == trip_id, TripDB.user_id == current_user["id"])
        .first()
    )
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip '{trip_id}' not found",
        )
    return TripResponse(**trip.to_dict())


# ── POST /api/trips ──────────────────────────────────────────────────────────

@router.post(
    "",
    response_model=TripResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new trip",
    responses={201: {"description": "Trip created"}},
)
def create_trip(
    trip_data: TripCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Create a new trip for the authenticated user.
    Persists the trip to PostgreSQL and returns the created trip.
    """
    trip_id = f"trip-{uuid.uuid4().hex[:8]}"

    new_trip = TripDB(
        id=trip_id,
        destination=trip_data.destination,
        duration=trip_data.duration,
        budget=trip_data.budget,
        eco_score=trip_data.eco_score,
        status=trip_data.status.value,
        date=trip_data.date,
        tags=trip_data.tags,
        activities=trip_data.activities,
        image=trip_data.image,
        state=trip_data.state,
        rating=trip_data.rating,
        user_id=current_user["id"],
    )
    db.add(new_trip)
    db.flush()

    # Auto-update activity log for the current month
    import datetime
    current_month = datetime.datetime.now().strftime("%b")  # e.g. "Aug"
    existing_log = (
        db.query(ActivityLogDB)
        .filter(
            ActivityLogDB.user_id == current_user["id"],
            ActivityLogDB.month == current_month,
        )
        .first()
    )
    if existing_log:
        existing_log.trips += 1
        existing_log.eco = (existing_log.eco + trip_data.eco_score) // 2
    else:
        db.add(ActivityLogDB(
            month=current_month,
            trips=1,
            eco=trip_data.eco_score,
            user_id=current_user["id"],
        ))

    db.commit()
    db.refresh(new_trip)

    return TripResponse(**new_trip.to_dict())


# ── PUT /api/trips/{trip_id} ─────────────────────────────────────────────────

@router.put(
    "/{trip_id}",
    response_model=TripResponse,
    summary="Update an existing trip",
    responses={
        200: {"description": "Trip updated"},
        404: {"description": "Trip not found"},
    },
)
def update_trip(
    trip_id: str,
    trip_data: TripUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Update a trip's fields (partial update supported — only provided fields change).
    Only the owner of the trip can update it.
    """
    trip = (
        db.query(TripDB)
        .filter(TripDB.id == trip_id, TripDB.user_id == current_user["id"])
        .first()
    )
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip '{trip_id}' not found",
        )

    # Apply only non-None fields from the update payload
    update_data = trip_data.model_dump(exclude_none=True)
    if "status" in update_data:
        update_data["status"] = update_data["status"].value

    for field, value in update_data.items():
        setattr(trip, field, value)

    db.commit()
    db.refresh(trip)

    return TripResponse(**trip.to_dict())


# ── DELETE /api/trips/{trip_id} ──────────────────────────────────────────────

@router.delete(
    "/{trip_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a trip",
    responses={
        204: {"description": "Trip deleted"},
        404: {"description": "Trip not found"},
    },
)
def delete_trip(
    trip_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Permanently delete a trip from PostgreSQL.
    Only the owner of the trip can delete it.
    """
    trip = (
        db.query(TripDB)
        .filter(TripDB.id == trip_id, TripDB.user_id == current_user["id"])
        .first()
    )
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip '{trip_id}' not found",
        )

    db.delete(trip)
    db.commit()
