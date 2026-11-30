from datetime import datetime, timezone
import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from ..database.mongodb import (
    get_recent_journeys,
    save_journey,
    get_journey_by_id,
    delete_journey,
)
from ..models.common import Coordinates
from ..models.journey import (
    JourneyCreateRequest,
    RecentJourneysResponse,
    JourneyDetailResponse,
)
from ..services.geocode_service import geocode_service
from ..services.recommendation_service import recommendation_service
from ..services.route_service import route_service
from ..services.transport_service import transport_service

logger = logging.getLogger("marga.routes.journey")

router = APIRouter(prefix="/api", tags=["Journey"])


@router.post("/journey")
async def create_journey(request: JourneyCreateRequest):
    """
    Complete end-to-end journey planning pipeline:
    1. Validates input
    2. Geocodes source and destination
    3. Calculates road route or estimated distance
    4. Computes multi-modal transport options
    5. Determines deterministic recommendation
    6. Persists journey history to MongoDB 'journey_history' collection
    7. Returns comparison to frontend
    """
    source_raw = (request.source or "").strip()
    destination_raw = (request.destination or "").strip()
    preference = (request.preference or "cheapest").strip().lower()
    user_id = (request.user_id or "").strip() or None

    if not source_raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Source location cannot be empty."
        )

    if not destination_raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Destination location cannot be empty."
        )

    if preference not in ("cheapest", "fastest", "balanced"):
        preference = "cheapest"

    # Step 1: Geocode both locations
    try:
        source_loc = await geocode_service.geocode_address(source_raw)
    except ValueError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unable to find source location: {err}"
        )
    except Exception as exc:
        logger.error(f"Geocoding source error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Geocoding service is temporarily unavailable."
        )

    try:
        dest_loc = await geocode_service.geocode_address(destination_raw)
    except ValueError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unable to find destination location: {err}"
        )
    except Exception as exc:
        logger.error(f"Geocoding destination error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Geocoding service is temporarily unavailable."
        )

    # Step 2: Calculate Route
    try:
        route_data = await route_service.calculate_route(source_loc, dest_loc)
    except Exception as exc:
        logger.error(f"Route calculation error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Route calculation is temporarily unavailable. Please try again."
        )

    distance_km = route_data["distance_km"]
    duration_minutes = route_data["duration_minutes"]
    is_estimated = route_data["is_estimated"]
    distance_type = route_data["distance_type"]
    notice = route_data.get("notice")
    data_source = route_data.get("data_source", "OPENROUTE_SERVICE")

    # Step 3: Compute Multi-modal Transport Options
    is_live = not is_estimated
    transport_response = transport_service.get_transport_options(
        distance_km=distance_km,
        base_duration_minutes=duration_minutes,
        is_live_road_data=is_live
    )
    transport_options = transport_response.options
    costs_map = transport_response.costs

    # Step 4: Calculate Recommendation
    recommendation = recommendation_service.compute_recommendation(
        transport_options=transport_options,
        preference=preference,
        distance_km=distance_km
    )

    selected_mode = recommendation.recommended_option.mode if recommendation and recommendation.recommended_option else None
    estimated_cost = recommendation.recommended_option.cost if recommendation and recommendation.recommended_option else None

    now_utc = datetime.now(timezone.utc)

    # Step 5: Save to MongoDB ('journey_history' collection)
    journey_doc = {
        "user_id": user_id,
        "source": source_loc.name,
        "destination": dest_loc.name,
        "source_coordinates": {
            "latitude": source_loc.latitude,
            "longitude": source_loc.longitude
        } if source_loc.latitude else None,
        "destination_coordinates": {
            "latitude": dest_loc.latitude,
            "longitude": dest_loc.longitude
        } if dest_loc.latitude else None,
        "distance_km": distance_km,
        "duration_minutes": duration_minutes,
        "selected_mode": selected_mode,
        "selected_preference": preference,
        "estimated_cost": estimated_cost,
        "route_distance_km": distance_km,
        "estimated_duration_minutes": duration_minutes,
        "is_estimated": is_estimated,
        "distance_type": distance_type,
        "notice": notice,
        "transport_options": [opt.model_dump() for opt in transport_options],
        "recommendation": recommendation.model_dump(),
        "costs": costs_map,
        "data_source": data_source,
        "created_at": now_utc,
        "timestamp": now_utc
    }

    journey_id = await save_journey(journey_doc)

    # Step 6: Return formatted response
    response_payload = {
        "success": True,
        "id": journey_id,
        "journey_id": journey_id,
        "user_id": user_id,
        "source": source_loc.name,
        "destination": dest_loc.name,
        "source_coordinates": journey_doc["source_coordinates"],
        "destination_coordinates": journey_doc["destination_coordinates"],
        "distance_km": distance_km,
        "duration_minutes": duration_minutes,
        "selected_mode": selected_mode,
        "selected_preference": preference,
        "estimated_cost": estimated_cost,
        "is_estimated": is_estimated,
        "distance_type": distance_type,
        "notice": notice,
        "transport_options": [opt.model_dump() for opt in transport_options],
        "recommendation": recommendation.model_dump(),
        "costs": costs_map,
        "data_source": data_source,
        "created_at": now_utc.isoformat(),
        "timestamp": now_utc.isoformat(),
        # CamelCase aliases for frontend compatibility:
        "distanceKm": distance_km,
        "durationMinutes": duration_minutes,
        "isEstimated": is_estimated,
        "selectedPreference": preference,
        "selectedMode": selected_mode,
        "estimatedCost": estimated_cost,
        "route": route_data.get("route")
    }

    return response_payload


@router.get("/journeys/recent", response_model=RecentJourneysResponse)
async def get_recent_journey_history(
    limit: int = Query(10, ge=1, le=50, description="Number of recent journeys to return"),
    user_id: Optional[str] = Query(None, description="Optional user_id to filter history")
):
    """
    Retrieve recently planned journeys stored in MongoDB Atlas ('journey_history').
    """
    journeys = await get_recent_journeys(limit=limit, user_id=user_id)
    return RecentJourneysResponse(
        success=True,
        count=len(journeys),
        journeys=journeys
    )


@router.get("/journeys/{journey_id}", response_model=JourneyDetailResponse)
async def get_single_journey(journey_id: str):
    """
    Retrieve single journey details by journey_id or MongoDB ObjectId.
    """
    journey = await get_journey_by_id(journey_id)
    if not journey:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Journey with ID #{journey_id} not found."
        )
    return JourneyDetailResponse(
        success=True,
        journey=journey
    )


@router.delete("/journeys/{journey_id}")
async def delete_single_journey(journey_id: str):
    """
    Delete a journey record from journey_history.
    """
    deleted = await delete_journey(journey_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Journey with ID #{journey_id} not found or already deleted."
        )
    return {
        "success": True,
        "message": f"Journey #{journey_id} successfully deleted from database."
    }
