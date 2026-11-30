import math
from typing import Optional, Tuple


def haversine_distance(coords1: Tuple[float, float], coords2: Tuple[float, float]) -> float:
    """
    Calculate the Haversine straight-line distance between two [longitude, latitude] coordinates.
    
    Args:
        coords1: (longitude, latitude) of point 1
        coords2: (longitude, latitude) of point 2
        
    Returns:
        Distance in kilometers, rounded to 2 decimal places.
    """
    lon1, lat1 = coords1
    lon2, lat2 = coords2

    r = 6371.0  # Earth's mean radius in kilometers

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * (math.sin(delta_lambda / 2.0) ** 2)
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    distance = r * c

    return round(distance, 2)


def is_within_india(lon: float, lat: float) -> bool:
    """
    Validate that coordinates fall within India's approximate geographic bounding box:
    Latitude: 6.0°N to 37.0°N
    Longitude: 68.0°E to 98.0°E
    """
    return (6.0 <= lat <= 37.0) and (68.0 <= lon <= 98.0)


def parse_coordinates(text: str) -> Optional[Tuple[float, float]]:
    """
    Parse a 'latitude, longitude' or 'longitude, latitude' string.
    Returns (longitude, latitude) if valid, or None.
    """
    if not isinstance(text, str) or "," not in text:
        return None

    parts = text.split(",")
    if len(parts) != 2:
        return None

    try:
        val1 = float(parts[0].strip())
        val2 = float(parts[1].strip())

        # If first value is in typical latitude range (-90 to 90) and second is longitude (-180 to 180)
        # Usually users enter "lat, lon" (e.g. "12.9345, 77.6050")
        if -90 <= val1 <= 90 and -180 <= val2 <= 180:
            return (val2, val1)  # (lon, lat)
        elif -180 <= val1 <= 180 and -90 <= val2 <= 90:
            return (val1, val2)  # (lon, lat)
    except ValueError:
        return None

    return None
