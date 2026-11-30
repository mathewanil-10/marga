import os
from pathlib import Path
from dotenv import load_dotenv

# Locate and load the closest .env file (check backend/.env then root .env)
backend_dir = Path(__file__).resolve().parent.parent
root_dir = backend_dir.parent

env_paths = [
    backend_dir / ".env",
    root_dir / ".env",
    root_dir / "env"
]

for p in env_paths:
    if p.exists():
        load_dotenv(dotenv_path=p, override=False)


class Settings:
    """Application settings loaded from environment variables."""

    # Server settings
    PORT: int = int(os.getenv("PORT", "8000"))
    HOST: str = os.getenv("HOST", "0.0.0.0")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", os.getenv("NODE_ENV", "development"))
    DEBUG: bool = ENVIRONMENT.lower() in ("development", "dev", "debug")

    # Database settings
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "marga_db")
    MONGODB_TIMEOUT_MS: int = int(os.getenv("MONGODB_TIMEOUT_MS", "5000"))

    @property
    def is_atlas_mongodb(self) -> bool:
        """Check if MONGODB_URI is configured for MongoDB Atlas."""
        uri = self.MONGODB_URI.lower()
        return "mongodb+srv://" in uri or "mongodb.net" in uri

    @property
    def masked_mongodb_uri(self) -> str:
        """Returns MONGODB_URI with credentials safely masked for secure logging."""
        import re
        uri = self.MONGODB_URI
        # Mask password in mongodb:// or mongodb+srv://
        return re.sub(r":([^@/]+)@", ":****@", uri)

    # External APIs (OpenRouteService is used for both Geocoding and Road Routing)
    ORS_API_KEY: str = (
        os.getenv("ORS_API_KEY") or
        os.getenv("MAPS_API_KEY") or
        os.getenv("GEOCODING_API_KEY") or
        ""
    ).strip()

    # External API client settings
    EXTERNAL_API_TIMEOUT_SECONDS: float = float(os.getenv("EXTERNAL_API_TIMEOUT", "7.0"))

    # Future integration keys (placeholders - not yet connected)
    TRAFFIC_API_KEY: str = os.getenv("TRAFFIC_API_KEY", "").strip()
    TRANSIT_API_KEY: str = os.getenv("TRANSIT_API_KEY", "").strip()
    FARE_API_KEY: str = os.getenv("FARE_API_KEY", "").strip()

    @property
    def has_maps_key(self) -> bool:
        return bool(self.ORS_API_KEY)


settings = Settings()
