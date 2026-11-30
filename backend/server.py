from contextlib import asynccontextmanager
import logging
from pathlib import Path
import sys

# Ensure project root is in sys.path so backend imports work with both `python backend/server.py` and `uvicorn`
backend_dir = Path(__file__).resolve().parent
project_root = backend_dir.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.config.settings import settings
from backend.database.mongodb import close_mongo_connection, connect_to_mongo, check_db_health
from backend.routes import (
    geocode_router,
    health_router,
    journey_router,
    recommendation_router,
    route_router,
    transport_router,
    user_router,
    crud_router,
)

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("marga.server")

# Resolve project directories
backend_dir = Path(__file__).resolve().parent
project_root = backend_dir.parent


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle: connect to MongoDB on startup, close on shutdown."""
    logger.info("Starting MARGA API Server...")
    await connect_to_mongo()
    yield
    logger.info("Shutting down MARGA API Server...")
    await close_mongo_connection()


app = FastAPI(
    title="MARGA — Smart Travel. Better Decisions.",
    description="Multi-Modal Transportation Comparison, Geocoding, Route Optimization, and Explainable Recommendation API.",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS for local development and web frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global Exception Handler to ensure no stack traces are leaked to users
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "message": "A server error occurred while processing your request. Please try again."
        }
    )


# Register API Routers
app.include_router(health_router)
app.include_router(geocode_router)
app.include_router(route_router)
app.include_router(transport_router)
app.include_router(recommendation_router)
app.include_router(journey_router)
app.include_router(user_router)
app.include_router(crud_router)


@app.get("/", include_in_schema=False)
async def root():
    db_health = await check_db_health()
    return {
        "name": "MARGA API — Multi-Modal Travel Optimizer",
        "version": "2.0.0",
        "status": "online",
        "database": db_health,
        "docs_url": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.server:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )
