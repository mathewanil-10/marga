from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from .common import Coordinates
from .transport import TransportOption
from .recommendation import RecommendationResponse


class JourneyCreateRequest(BaseModel):
    source: str = Field(..., min_length=1, description="Starting location name or address")
    destination: str = Field(..., min_length=1, description="Destination location name or address")
    preference: str = Field("cheapest", description="User preference: 'cheapest', 'fastest', or 'balanced'")
    user_id: Optional[str] = Field(None, description="Optional ID of the user planning this journey")


class JourneyRecord(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    journey_id: Optional[str] = None
    user_id: Optional[str] = None
    source: str
    destination: str
    source_coordinates: Optional[Coordinates] = None
    destination_coordinates: Optional[Coordinates] = None
    selected_preference: str
    selected_mode: Optional[str] = None
    estimated_cost: Optional[float] = None
    route_distance_km: float
    estimated_duration_minutes: int
    is_estimated: bool
    distance_type: str = "road"
    notice: Optional[str] = None
    transport_options: List[TransportOption]
    recommendation: RecommendationResponse
    costs: Dict[str, int] = Field(default_factory=dict)
    data_source: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        populate_by_name = True


class JourneyResponse(BaseModel):
    success: bool
    id: Optional[str] = None
    journey_id: Optional[str] = None
    user_id: Optional[str] = None
    source: str
    destination: str
    source_coordinates: Optional[Coordinates] = None
    destination_coordinates: Optional[Coordinates] = None
    distance_km: float
    duration_minutes: int
    is_estimated: bool
    distance_type: str = "road"
    notice: Optional[str] = None
    selected_preference: str
    selected_mode: Optional[str] = None
    estimated_cost: Optional[float] = None
    transport_options: List[TransportOption]
    recommendation: RecommendationResponse
    costs: Dict[str, int] = Field(default_factory=dict, description="Costs object for frontend compatibility")
    data_source: str
    created_at: Optional[str] = None
    timestamp: str
    message: Optional[str] = None


class RecentJourneysResponse(BaseModel):
    success: bool
    count: int
    journeys: List[Dict[str, Any]]


class JourneyDetailResponse(BaseModel):
    success: bool
    journey: Optional[Dict[str, Any]] = None
    message: Optional[str] = None
