from typing import Optional
from pydantic import BaseModel
from .common import LocationInfo


class GeocodeResponse(BaseModel):
    success: bool
    location: Optional[LocationInfo] = None
    message: Optional[str] = None
