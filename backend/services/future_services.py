"""
Future-Ready Services Architecture for MARGA.

This module defines clean service interfaces for integrations planned in future releases.
These services are intentionally unactivated until live credentials and APIs are configured,
preventing simulated APIs from being misrepresented as live production services.
"""

from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional
from ..config.settings import settings


class TrafficServiceProvider(ABC):
    """Interface for real-time traffic congestion APIs (e.g. TomTom, Google Traffic, Here)."""

    @abstractmethod
    async def get_traffic_congestion_factor(self, lon: float, lat: float) -> float:
        """Returns traffic delay multiplier (1.0 = free flow, >1.0 = congestion delay)."""
        pass


class PublicTransportServiceProvider(ABC):
    """Interface for live public transit schedule & tracking (e.g. BMTC GTFS-RT, Chalo, BMRCL)."""

    @abstractmethod
    async def get_next_departures(self, stop_id: str) -> List[Dict[str, Any]]:
        """Returns upcoming live bus/metro departures."""
        pass


class LiveFareServiceProvider(ABC):
    """Interface for live ride-hailing pricing and surge (e.g. Uber Ride Estimates API, Ola)."""

    @abstractmethod
    async def get_live_fare_quote(self, src_lat: float, src_lon: float, dst_lat: float, dst_lon: float) -> Dict[str, Any]:
        """Returns live dynamic price quote with surge multipliers."""
        pass


class MLPredictionServiceProvider(ABC):
    """Interface for machine learning commute duration & cost regression models."""

    @abstractmethod
    async def predict_travel_duration(self, features: Dict[str, Any]) -> float:
        """Predict journey duration using trained ML model."""
        pass


class AuthenticationServiceProvider(ABC):
    """Interface for secure user identity and token management (e.g. JWT, OAuth2)."""

    @abstractmethod
    async def verify_token(self, token: str) -> Optional[Dict[str, Any]]:
        """Verify user authentication token."""
        pass


# Placeholder instances documenting current availability
class PlaceholderTrafficService(TrafficServiceProvider):
    def __init__(self):
        self.is_connected = bool(settings.TRAFFIC_API_KEY)

    async def get_traffic_congestion_factor(self, lon: float, lat: float) -> float:
        # Default nominal factor when live traffic provider is not configured
        return 1.0


class PlaceholderTransitService(PublicTransportServiceProvider):
    def __init__(self):
        self.is_connected = bool(settings.TRANSIT_API_KEY)

    async def get_next_departures(self, stop_id: str) -> List[Dict[str, Any]]:
        return []


class PlaceholderFareService(LiveFareServiceProvider):
    def __init__(self):
        self.is_connected = bool(settings.FARE_API_KEY)

    async def get_live_fare_quote(self, src_lat: float, src_lon: float, dst_lat: float, dst_lon: float) -> Dict[str, Any]:
        return {}


traffic_service = PlaceholderTrafficService()
transit_service = PlaceholderTransitService()
live_fare_service = PlaceholderFareService()
