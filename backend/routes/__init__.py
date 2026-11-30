from .health import router as health_router
from .geocode import router as geocode_router
from .route import router as route_router
from .transport import router as transport_router
from .recommendation import router as recommendation_router
from .journey import router as journey_router
from .user import router as user_router
from .crud import router as crud_router

__all__ = [
    "health_router",
    "geocode_router",
    "route_router",
    "transport_router",
    "recommendation_router",
    "journey_router",
    "user_router",
    "crud_router",
]
