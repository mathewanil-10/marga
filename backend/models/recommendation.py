from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from .transport import TransportOption


class RecommendationRequest(BaseModel):
    transport_options: List[TransportOption] = Field(..., description="List of transport options to evaluate")
    preference: str = Field("cheapest", description="User preference: 'cheapest', 'fastest', or 'balanced'")
    distance_km: Optional[float] = Field(None, description="Trip distance in km for practical boundary filtering")


class RecommendationResponse(BaseModel):
    success: bool
    preference: str
    recommended_option: TransportOption
    reason: str
    comparison: Dict[str, Any] = Field(default_factory=dict, description="Comparison metrics and scoring details")
