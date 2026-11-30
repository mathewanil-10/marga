from fastapi import APIRouter
from ..config.settings import settings
from ..database.mongodb import check_db_health

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
async def health_check():
    """
    Check the health status of MARGA backend, database, and external providers.
    """
    db_health = await check_db_health()

    return {
        "status": "healthy",
        "service": "MARGA API",
        "version": "2.0.0",
        "environment": settings.ENVIRONMENT,
        "database": db_health,
        "external_providers": {
            "geocoding_and_routing": {
                "provider": "OpenRouteService",
                "configured": bool(settings.ORS_API_KEY)
            },
            "live_traffic": {
                "configured": bool(settings.TRAFFIC_API_KEY)
            },
            "live_transit": {
                "configured": bool(settings.TRANSIT_API_KEY)
            }
        }
    }
