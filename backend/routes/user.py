import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from ..database.mongodb import (
    create_user,
    get_all_users,
    get_user_by_id,
    get_user_by_email,
    update_user,
    get_recent_journeys,
)
from ..models.user import (
    UserCreateRequest,
    UserUpdateRequest,
    UserResponse,
    UserListResponse,
)
from ..models.journey import RecentJourneysResponse

logger = logging.getLogger("marga.routes.user")

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register_user(request: UserCreateRequest):
    """
    Register or get existing user in MongoDB Atlas 'users' collection.
    Stores name, email, created_at, and travel_preferences.
    """
    payload = {
        "name": request.name.strip(),
        "email": request.email.strip().lower(),
        "travel_preferences": request.travel_preferences.model_dump() if request.travel_preferences else {}
    }

    user = await create_user(payload)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to register user. Database service may be unavailable."
        )

    return UserResponse(
        success=True,
        user_id=user["user_id"],
        name=user["name"],
        email=user["email"],
        created_at=user["created_at"],
        travel_preferences=user.get("travel_preferences")
    )


@router.get("", response_model=UserListResponse)
async def list_users(
    limit: int = Query(50, ge=1, le=100, description="Max users to return")
):
    """
    List registered users from MongoDB Atlas.
    """
    users = await get_all_users(limit=limit)
    return UserListResponse(
        success=True,
        count=len(users),
        users=users
    )


@router.get("/{user_id}", response_model=UserResponse)
async def get_user_profile(user_id: str):
    """
    Retrieve user profile by user_id or ObjectId.
    """
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User #{user_id} not found."
        )

    return UserResponse(
        success=True,
        user_id=user["user_id"],
        name=user["name"],
        email=user["email"],
        created_at=user["created_at"],
        travel_preferences=user.get("travel_preferences")
    )


@router.put("/{user_id}", response_model=UserResponse)
async def update_user_profile(user_id: str, request: UserUpdateRequest):
    """
    Update user name, email, or travel_preferences.
    """
    update_data = {}
    if request.name is not None:
        update_data["name"] = request.name.strip()
    if request.email is not None:
        update_data["email"] = request.email.strip().lower()
    if request.travel_preferences is not None:
        update_data["travel_preferences"] = request.travel_preferences.model_dump()

    user = await update_user(user_id, update_data)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User #{user_id} not found or update could not be processed."
        )

    return UserResponse(
        success=True,
        user_id=user["user_id"],
        name=user["name"],
        email=user["email"],
        created_at=user["created_at"],
        travel_preferences=user.get("travel_preferences")
    )


@router.get("/{user_id}/journeys", response_model=RecentJourneysResponse)
async def get_user_journey_history(
    user_id: str,
    limit: int = Query(20, ge=1, le=100, description="Number of user journeys to return")
):
    """
    Retrieve journey history for a specific user.
    """
    # Verify user exists
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User #{user_id} not found."
        )

    journeys = await get_recent_journeys(limit=limit, user_id=user["user_id"])
    return RecentJourneysResponse(
        success=True,
        count=len(journeys),
        journeys=journeys
    )
