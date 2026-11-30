import logging
from typing import Dict, List
from ..models.transport import TransportOption, TransportOptionsResponse

logger = logging.getLogger("marga.services.transport")


class TransportService:
    """
    Generates structured travel options across 6 transportation modes.
    Clearly distinguishes REAL_API_DATA vs ESTIMATED_MODEL data sources.
    """

    def get_transport_options(
        self,
        distance_km: float,
        base_duration_minutes: int,
        is_live_road_data: bool = True
    ) -> TransportOptionsResponse:
        """
        Generate transport estimates for Bus, Metro, Cab, Auto, Bike, and Walking.
        """
        dist = max(0.1, distance_km)
        base_mins = max(1, base_duration_minutes)

        # Fare Models (Indian Rupees - Bengaluru commute market reference):
        # Bus: ₹2.5/km, minimum ₹10 (BMTC ordinary/express average)
        bus_cost = max(10, round(dist * 2.5))
        bus_time = max(15, round(base_mins * 1.4) + 10)

        # Metro: ₹4.0/km, minimum ₹10 (BMRCL slab structure)
        metro_cost = max(10, round(dist * 4.0))
        metro_time = max(10, round(base_mins * 0.9) + 5)

        # Cab: ₹50 base + ₹15/km (Uber/Ola aggregate estimate)
        cab_cost = round(50 + dist * 15.0)
        cab_time = base_mins

        # Auto: ₹30 base + ₹12/km (Bengaluru auto meter structure)
        auto_cost = round(30 + dist * 12.0)
        auto_time = max(8, round(base_mins * 1.1))

        # Bike: ₹3.0/km, minimum ₹20 (Rapido/Bounce model)
        bike_cost = max(20, round(dist * 3.0))
        bike_time = max(5, round(base_mins * 0.85))

        # Walking: Free
        walking_cost = 0
        walking_time = round(dist * 12)  # ~5 km/h walking speed

        # Source tagging: cab time comes directly from ORS road routing if live
        cab_source = (
            "REAL_API_DATA (OpenRouteService Road Route)"
            if is_live_road_data
            else "ESTIMATED_MODEL (Haversine Distance)"
        )

        options: List[TransportOption] = [
            TransportOption(
                mode="bus",
                name="Bus",
                estimated_time_minutes=bus_time,
                estimated_cost_inr=bus_cost,
                delay_risk="moderate",
                data_source="ESTIMATED_MODEL (BMTC Fare Reference)",
                icon="🚌",
                tag="Budget-friendly",
                badge_color="bg-green-100 text-secondary",
                description="Economical choice for daily commuting across major city routes."
            ),
            TransportOption(
                mode="metro",
                name="Metro",
                estimated_time_minutes=metro_time,
                estimated_cost_inr=metro_cost,
                delay_risk="low",
                data_source="ESTIMATED_MODEL (BMRCL Slab Reference)",
                icon="🚇",
                tag="Time-saving",
                badge_color="bg-blue-100 text-primary",
                description="Fast and predictable transit avoiding surface traffic delays."
            ),
            TransportOption(
                mode="cab",
                name="Cab",
                estimated_time_minutes=cab_time,
                estimated_cost_inr=cab_cost,
                delay_risk="moderate",
                data_source=cab_source,
                icon="🚕",
                tag="Comfortable",
                badge_color="bg-orange-100 text-warning",
                description="Direct door-to-door comfort with private seating."
            ),
            TransportOption(
                mode="auto",
                name="Auto",
                estimated_time_minutes=auto_time,
                estimated_cost_inr=auto_cost,
                delay_risk="low",
                data_source="ESTIMATED_MODEL (Bengaluru Auto Meter Reference)",
                icon="🛺",
                tag="Convenient",
                badge_color="bg-purple-100 text-purple-700",
                description="Great for quick point-to-point urban trips."
            ),
            TransportOption(
                mode="bike",
                name="Bike",
                estimated_time_minutes=bike_time,
                estimated_cost_inr=bike_cost,
                delay_risk="low",
                data_source="ESTIMATED_MODEL (Urban Bike Taxi Reference)",
                icon="🏍️",
                tag="Flexible",
                badge_color="bg-green-100 text-secondary",
                description="Nimbly navigates through city traffic quickly."
            ),
            TransportOption(
                mode="walking",
                name="Walking",
                estimated_time_minutes=walking_time,
                estimated_cost_inr=walking_cost,
                delay_risk="low",
                data_source="ESTIMATED_MODEL (5 km/h Walking Velocity)",
                icon="🚶",
                tag="Free & Healthy",
                badge_color="bg-emerald-100 text-emerald-800",
                description="Zero cost option perfect for short distances."
            ),
        ]

        costs_map = {
            "bus": bus_cost,
            "metro": metro_cost,
            "cab": cab_cost,
            "auto": auto_cost,
            "bike": bike_cost,
            "walking": walking_cost,
        }

        return TransportOptionsResponse(
            success=True,
            distance_km=distance_km,
            base_duration_minutes=base_duration_minutes,
            options=options,
            costs=costs_map,
            note="Fares and durations clearly distinguish live route calculations from model estimates."
        )


transport_service = TransportService()
