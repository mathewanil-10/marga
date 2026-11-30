import logging
from typing import Optional, Tuple
import httpx

from ..config.settings import settings
from ..models.common import LocationInfo
from ..utils.geo import is_within_india, parse_coordinates

logger = logging.getLogger("marga.services.geocode")

# Known landmark coordinates for resilient offline/fallback testing in Bengaluru
KNOWN_BENGALURU_LOCATIONS = {
    "christ university": (77.6050, 12.9345, "Christ (Deemed to be University), Hosur Road, Bengaluru"),
    "christ university bengaluru": (77.6050, 12.9345, "Christ (Deemed to be University), Hosur Road, Bengaluru"),
    "majestic": (77.5726, 12.9774, "Majestic (Kempegowda Bus Station), Bengaluru"),
    "majestic bus stand": (77.5726, 12.9774, "Majestic Bus Station, Bengaluru"),
    "kempegowda bus station": (77.5726, 12.9774, "Kempegowda Bus Station, Majestic, Bengaluru"),
    "kempegowda international airport": (77.7066, 13.1986, "Kempegowda International Airport, Devanahalli, Bengaluru"),
    "airport": (77.7066, 13.1986, "Kempegowda International Airport, Bengaluru"),
    "koramangala": (77.6229, 12.9352, "Koramangala, Bengaluru"),
    "indiranagar": (77.6412, 12.9784, "Indiranagar, Bengaluru"),
    "mg road": (77.6075, 12.9756, "Mahatma Gandhi Road, Bengaluru"),
    "whitefield": (77.7499, 12.9698, "Whitefield, Bengaluru"),
    "electronic city": (77.6648, 12.8452, "Electronic City, Bengaluru"),
    "jayanagar": (77.5855, 12.9308, "Jayanagar, Bengaluru"),
    "hebbal": (77.5913, 13.0358, "Hebbal, Bengaluru"),
    "yeshwantpur": (77.5505, 13.0238, "Yeshwantpur Railway Station, Bengaluru"),
}


class GeocodeService:
    """Service for geocoding human-readable addresses to geographic coordinates."""

    def __init__(self):
        self.api_key = settings.ORS_API_KEY
        self.timeout = settings.EXTERNAL_API_TIMEOUT_SECONDS

    async def geocode_address(self, address: str) -> LocationInfo:
        """
        Convert an address or place name into geographic coordinates.
        
        Returns:
            LocationInfo with name, latitude, longitude, and formatted_address.
            
        Raises:
            ValueError: If address is empty, location cannot be resolved, or is invalid.
        """
        if not address or not address.strip():
            raise ValueError("Address cannot be empty.")

        query = address.strip()

        # Step 1: Check if input is direct coordinates (e.g., "12.9345, 77.6050")
        parsed = parse_coordinates(query)
        if parsed:
            lon, lat = parsed
            return LocationInfo(
                name=f"{lat:.4f}, {lon:.4f}",
                latitude=lat,
                longitude=lon,
                formatted_address=f"Coordinates ({lat:.4f}°N, {lon:.4f}°E)"
            )

        # Step 2: Attempt live external geocoding if API key is configured
        if self.api_key:
            try:
                location = await self._geocode_via_openrouteservice(query)
                if location:
                    return location
            except ValueError:
                # Re-raise explicit validation errors (e.g. outside country bounds)
                raise
            except Exception as exc:
                logger.warning(
                    f"External geocoding failed for '{query}': {exc}. Trying fallback..."
                )

        # Step 3: Resilient fallback for common locations / offline demo
        normalized = query.lower().replace(",", "").replace("-", " ")
        for key, (lon, lat, formatted) in KNOWN_BENGALURU_LOCATIONS.items():
            if key in normalized or normalized in key:
                logger.info(f"Resolved '{query}' using local landmark index.")
                return LocationInfo(
                    name=query,
                    latitude=lat,
                    longitude=lon,
                    formatted_address=formatted
                )

        # If all attempts failed
        if not self.api_key:
            raise ValueError(
                f"Location '{query}' could not be resolved. "
                "OpenRouteService API key is missing and location was not in the local index."
            )
        else:
            raise ValueError(f"Unable to find location for: '{query}'. Please enter a more specific place name.")

    async def _geocode_via_openrouteservice(self, query: str) -> Optional[LocationInfo]:
        """Calls OpenRouteService Pelias Geocode API."""
        url = "https://api.openrouteservice.org/geocode/search"
        params = {
            "api_key": self.api_key,
            "text": query,
            "size": 1,
            "boundary.country": "IND",
            "focus.point.lon": 77.5946,
            "focus.point.lat": 12.9716
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.get(url, params=params)

            if response.status_code == 429:
                logger.error("OpenRouteService geocoding rate limit exceeded (HTTP 429).")
                return None
            elif response.status_code == 401 or response.status_code == 403:
                logger.error("OpenRouteService geocoding unauthorized. Check ORS_API_KEY.")
                return None
            elif response.status_code != 200:
                logger.warning(f"OpenRouteService geocoding HTTP {response.status_code}: {response.text}")
                return None

            data = response.json()
            features = data.get("features", [])
            if not features:
                return None

            feature = features[0]
            coordinates = feature.get("geometry", {}).get("coordinates", [])
            if len(coordinates) < 2:
                return None

            lon, lat = coordinates[0], coordinates[1]

            # Validate coordinate bounds
            if not is_within_india(lon, lat):
                raise ValueError(
                    f"Location '{query}' was resolved outside India. "
                    "Please use a more specific name (e.g. 'Majestic Bus Stand, Bengaluru')."
                )

            properties = feature.get("properties", {})
            label = properties.get("label") or properties.get("name") or query

            return LocationInfo(
                name=query,
                latitude=lat,
                longitude=lon,
                formatted_address=label
            )


geocode_service = GeocodeService()
