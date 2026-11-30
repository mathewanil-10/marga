import logging
from typing import Any, Dict
from fastapi import APIRouter, HTTPException, status
from ..models.route import RouteRequest, RouteResponse
from ..services.route_service import route_service

logger = logging.getLogger("marga.routes.route")

router = APIRouter(prefix="/api", tags=["Route"])


@router.post("/route")
async def calculate_route(request: RouteRequest):
    """
    Calculate travel route, road distance, and duration between source and destination.
    Falls back gracefully to Haversine straight-line model when road routing is unavailable.
    """
    try:
        result = await route_service.calculate_route(
            source=request.source,
            destination=request.destination,
            profile=request.profile or "driving-car"
        )

        # Include both snake_case and camelCase keys for seamless frontend compatibility
        result["distanceKm"] = result["distance_km"]
        result["durationMinutes"] = result["duration_minutes"]
        result["isEstimated"] = result["is_estimated"]
        result["distanceType"] = result["distance_type"]

        return result
    except ValueError as val_err:
        logger.warning(f"Route calculation validation error: {val_err}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err)
        )
    except Exception as exc:
        logger.error(f"Route processing error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process travel route. Please verify your starting point and destination."
        )
