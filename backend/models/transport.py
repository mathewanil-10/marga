from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class TransportOption(BaseModel):
    mode: str = Field(..., description="Transport mode identifier (bus, metro, cab, auto, bike, walking)")
    name: str = Field(..., description="Display name for the mode")
    estimated_time_minutes: int = Field(..., ge=0, description="Estimated trip duration in minutes")
    estimated_cost_inr: int = Field(..., ge=0, description="Estimated trip cost in Indian Rupees")
    delay_risk: str = Field(..., description="Risk of traffic or schedule delay (low, moderate, high)")
    data_source: str = Field(
        ...,
        description="Source of this estimate, clearly distinguishing REAL API DATA vs ESTIMATED/MOCK DATA"
    )
    icon: Optional[str] = None
    tag: Optional[str] = None
    badge_color: Optional[str] = None
    description: Optional[str] = None


class TransportOptionsResponse(BaseModel):
    success: bool
    distance_km: float
    base_duration_minutes: int
    options: List[TransportOption]
    costs: Dict[str, int] = Field(default_factory=dict, description="Simple cost mapping for frontend compatibility")
    note: Optional[str] = None
