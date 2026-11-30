from typing import Any, Optional, Union
from pydantic import BaseModel, Field
from .common import Coordinates, LocationInfo


class RouteRequest(BaseModel):
    source: Union[Coordinates, LocationInfo, str] = Field(..., description="Source coordinates or location name")
    destination: Union[Coordinates, LocationInfo, str] = Field(..., description="Destination coordinates or location name")
    profile: Optional[str] = Field("driving-car", description="ORS routing profile (e.g. driving-car, foot-walking)")


class RouteResponse(BaseModel):
    success: bool
    source: Union[LocationInfo, dict, str]
    destination: Union[LocationInfo, dict, str]
    distance_km: float
    duration_minutes: int
    is_estimated: bool
    distance_type: str = "road"  # "road" or "approximate"
    notice: Optional[str] = None
    route: Optional[Any] = None
    message: Optional[str] = None
