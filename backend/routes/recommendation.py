import logging
from fastapi import APIRouter, HTTPException, status
from ..models.recommendation import RecommendationRequest, RecommendationResponse
from ..services.recommendation_service import recommendation_service

logger = logging.getLogger("marga.routes.recommendation")

router = APIRouter(prefix="/api", tags=["Recommendation"])


@router.post("/recommendation", response_model=RecommendationResponse)
async def generate_recommendation(request: RecommendationRequest):
    """
    Score and recommend the optimal transport option based on user preference
    (Cheapest, Fastest, or Balanced) using deterministic and explainable heuristics.
    """
    try:
        if not request.transport_options:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="transport_options list cannot be empty."
            )

        return recommendation_service.compute_recommendation(
            transport_options=request.transport_options,
            preference=request.preference,
            distance_km=request.distance_km
        )
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err)
        )
    except Exception as exc:
        logger.error(f"Recommendation generation error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to compute recommendation for the given transport options."
        )
