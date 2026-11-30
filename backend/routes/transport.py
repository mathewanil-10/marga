import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field
from ..models.transport import TransportOptionsResponse
from ..services.transport_service import transport_service

logger = logging.getLogger("marga.routes.transport")

router = APIRouter(prefix="/api", tags=["Transport Options"])


class CostCalculationRequest(BaseModel):
    distanceKm: float = Field(..., ge=0, description="Distance in kilometers")


@router.get("/transport-options", response_model=TransportOptionsResponse)
async def get_transport_options(
    distance_km: float = Query(5.0, ge=0.1, description="Trip distance in kilometers"),
    duration_minutes: Optional[int] = Query(None, ge=1, description="Base driving duration in minutes"),
    is_live_road_data: bool = Query(True, description="Whether base distance/duration was obtained from live routing API")
):
    """
    Retrieve structured transport options and estimates for Bus, Metro, Cab, Auto, Bike, and Walking.
    Clearly marks data source as REAL_API_DATA or ESTIMATED_MODEL.
    """
    base_duration = duration_minutes or max(5, round((distance_km / 25.0) * 60))

    return transport_service.get_transport_options(
        distance_km=distance_km,
        base_duration_minutes=base_duration,
        is_live_road_data=is_live_road_data
    )


@router.post("/calculate-cost")
async def calculate_cost_legacy(request: CostCalculationRequest):
    """
    Backward-compatible legacy endpoint calculating cost estimates by distance.
    Maintains compatibility with existing frontend callers.
    """
    dist = request.distanceKm
    costs = {
        "bus": max(10, round(dist * 2.5)),
        "metro": max(10, round(dist * 4.0)),
        "cab": round(50 + dist * 15.0),
        "auto": round(30 + dist * 12.0),
        "bike": max(20, round(dist * 3.0)),
        "walking": 0
    }

    return {
        "success": True,
        "distanceKm": dist,
        "currency": "INR",
        "costs": costs,
        "estimatedCosts": costs,
        "note": "These travel costs are calculated using standard commute rate models."
    }
