from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


class TravelPreferences(BaseModel):
    """User travel preferences for recommendation algorithms."""
    priority: str = Field("cheapest", description="Preference priority: 'cheapest', 'fastest', or 'balanced'")
    preferred_mode: Optional[str] = Field(None, description="Preferred transit mode: metro, bus, cab, auto, bike, walking")
    max_walking_distance_km: Optional[float] = Field(2.0, description="Max acceptable walking distance in km")
    avoid_high_traffic: Optional[bool] = Field(False, description="Whether to avoid heavily congested routes")


class UserCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, description="User's full name")
    email: str = Field(..., min_length=3, description="User's email address")
    travel_preferences: Optional[TravelPreferences] = Field(default_factory=TravelPreferences)


class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    email: Optional[str] = Field(None, min_length=3)
    travel_preferences: Optional[TravelPreferences] = None


class UserResponse(BaseModel):
    success: bool = True
    user_id: str
    name: str
    email: str
    created_at: str
    travel_preferences: Optional[Dict[str, Any]] = None


class UserListResponse(BaseModel):
    success: bool = True
    count: int
    users: List[Dict[str, Any]]
