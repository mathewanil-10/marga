import logging
from typing import Any, Dict, Optional, Tuple, Union
import httpx

from ..config.settings import settings
from ..models.common import Coordinates, LocationInfo
from ..utils.geo import haversine_distance
from .geocode_service import geocode_service

logger = logging.getLogger("marga.services.route")


class RouteService:
    """Service for computing routes, distances, and travel times."""

    def __init__(self):
        self.api_key = settings.ORS_API_KEY
        self.timeout = settings.EXTERNAL_API_TIMEOUT_SECONDS

    async def resolve_point(
        self, point: Union[Coordinates, LocationInfo, Dict[str, Any], str]
    ) -> Tuple[float, float, str]:
        """
        Resolves a coordinate point or place name to (longitude, latitude, display_name).
        """
        if isinstance(point, Coordinates):
            return (point.longitude, point.latitude, f"{point.latitude:.4f}, {point.longitude:.4f}")
        elif isinstance(point, LocationInfo):
            if point.longitude is not None and point.latitude is not None:
                return (point.longitude, point.latitude, point.name)
            loc = await geocode_service.geocode_address(point.name)
            return (loc.longitude, loc.latitude, loc.name)
        elif isinstance(point, dict):
            # Check for latitude/longitude keys
            if "latitude" in point and "longitude" in point:
                lat = float(point["latitude"])
                lon = float(point["longitude"])
                name = point.get("name", f"{lat:.4f}, {lon:.4f}")
                return (lon, lat, name)
            elif "name" in point:
                loc = await geocode_service.geocode_address(point["name"])
                return (loc.longitude, loc.latitude, loc.name)
        elif isinstance(point, str):
            loc = await geocode_service.geocode_address(point)
            return (loc.longitude, loc.latitude, loc.name)

        raise ValueError(f"Invalid coordinate or location specification: {point}")

    async def calculate_route(
        self,
        source: Union[Coordinates, LocationInfo, Dict[str, Any], str],
        destination: Union[Coordinates, LocationInfo, Dict[str, Any], str],
        profile: str = "driving-car"
    ) -> Dict[str, Any]:
        """
        Calculate route between source and destination.
        
        Tries OpenRouteService directions API first, falling back to Haversine
        approximation if directions are unavailable or unconfigured.
        """
        src_lon, src_lat, src_name = await self.resolve_point(source)
        dst_lon, dst_lat, dst_name = await self.resolve_point(destination)

        # Try OpenRouteService Directions API if key is present
        if self.api_key:
            try:
                ors_result = await self._calculate_ors_directions(
                    (src_lon, src_lat), (dst_lon, dst_lat), profile=profile
                )
                if ors_result:
                    return {
                        "success": True,
                        "source": {"name": src_name, "latitude": src_lat, "longitude": src_lon},
                        "destination": {"name": dst_name, "latitude": dst_lat, "longitude": dst_lon},
                        "distance_km": ors_result["distance_km"],
                        "duration_minutes": ors_result["duration_minutes"],
                        "is_estimated": False,
                        "distance_type": "road",
                        "notice": None,
                        "route": ors_result.get("geometry"),
                        "data_source": "OPENROUTE_SERVICE"
                    }
            except Exception as exc:
                logger.warning(f"Live directions failed ({exc}). Falling back to Haversine straight-line model.")

        # Fallback: Haversine distance with estimated urban travel speed
        straight_dist = haversine_distance((src_lon, src_lat), (dst_lon, dst_lat))
        distance_km = max(0.5, straight_dist)
        # Average urban speed ~25 km/h
        duration_minutes = max(5, round((distance_km / 25.0) * 60))

        return {
            "success": True,
            "source": {"name": src_name, "latitude": src_lat, "longitude": src_lon},
            "destination": {"name": dst_name, "latitude": dst_lat, "longitude": dst_lon},
            "distance_km": distance_km,
            "duration_minutes": duration_minutes,
            "is_estimated": True,
            "distance_type": "approximate",
            "notice": "Approximate straight-line distance. Road routing is temporarily unavailable. This is NOT the actual road distance.",
            "route": None,
            "data_source": "ESTIMATED_HAVERSINE_FALLBACK"
        }

    async def _calculate_ors_directions(
        self,
        src_coords: Tuple[float, float],
        dst_coords: Tuple[float, float],
        profile: str = "driving-car"
    ) -> Optional[Dict[str, Any]]:
        """Call OpenRouteService directions endpoint."""
        url = f"https://api.openrouteservice.org/v2/directions/{profile}/json"
        headers = {
            "Authorization": self.api_key,
            "Content-Type": "application/json"
        }
        body = {
            "coordinates": [
                [src_coords[0], src_coords[1]],
                [dst_coords[0], dst_coords[1]]
            ]
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(url, headers=headers, json=body)

            if response.status_code != 200:
                logger.warning(f"OpenRouteService directions HTTP {response.status_code}: {response.text}")
                return None

            data = response.json()
            routes = data.get("routes", [])
            if not routes:
                return None

            route = routes[0]
            summary = route.get("summary", {})
            distance_meters = summary.get("distance", 0)
            duration_seconds = summary.get("duration", 0)

            distance_km = round(distance_meters / 1000.0, 2)
            duration_minutes = max(1, round(duration_seconds / 60.0))

            return {
                "distance_km": distance_km,
                "duration_minutes": duration_minutes,
                "geometry": route.get("geometry")
            }


route_service = RouteService()
