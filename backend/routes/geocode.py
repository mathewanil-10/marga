import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from ..models.geocode import GeocodeResponse
from ..services.geocode_service import geocode_service

logger = logging.getLogger("marga.routes.geocode")

router = APIRouter(prefix="/api", tags=["Geocoding"])


@router.get("/geocode", response_model=GeocodeResponse)
async def geocode_address(
    address: Optional[str] = Query(None, description="Place name, landmark, or address to geocode")
):
    """
    Geocode an address to latitude and longitude coordinates.
    Hides external provider details and API keys from the frontend.
    """
    if not address or not address.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Address query parameter is required."
        )

    try:
        location = await geocode_service.geocode_address(address)
        return GeocodeResponse(
            success=True,
            location=location
        )
    except ValueError as val_err:
        logger.warning(f"Geocoding validation error: {val_err}")
        return GeocodeResponse(
            success=False,
            location=None,
            message=str(val_err)
        )
    except Exception as exc:
        logger.error(f"Unexpected geocoding error: {exc}")
        return GeocodeResponse(
            success=False,
            location=None,
            message="Location geocoding service is temporarily unavailable. Please try again."
        )
