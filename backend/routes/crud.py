import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

logger = logging.getLogger("marga.routes.crud")

router = APIRouter(tags=["CRUD (Routes & Journeys)"])

DB_PATH = Path(__file__).resolve().parent.parent.parent / "db.json"


def _read_db() -> Dict[str, Any]:
    if not DB_PATH.exists():
        return {"routes": [], "journeys": []}
    try:
        with open(DB_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error reading db.json: {e}")
        return {"routes": [], "journeys": []}


def _write_db(data: Dict[str, Any]) -> None:
    try:
        with open(DB_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        logger.error(f"Error writing db.json: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update database storage."
        )


# ============================================================================
# /routes ENDPOINTS (Compatible with JSON Server & FastAPI on port 8000)
# ============================================================================

@router.get("/routes")
@router.get("/api/routes")
async def get_all_routes():
    db = _read_db()
    return db.get("routes", [])


@router.get("/routes/{route_id}")
@router.get("/api/routes/{route_id}")
async def get_route(route_id: str):
    db = _read_db()
    routes = db.get("routes", [])
    for r in routes:
        if str(r.get("id")) == str(route_id):
            return r
    raise HTTPException(status_code=404, detail="Route not found")


@router.post("/routes", status_code=status.HTTP_201_CREATED)
@router.post("/api/routes", status_code=status.HTTP_201_CREATED)
async def create_route(payload: Dict[str, Any]):
    db = _read_db()
    routes = db.get("routes", [])
    # Generate new integer id
    existing_ids = [int(r.get("id", 0)) for r in routes if str(r.get("id", "")).isdigit()]
    new_id = (max(existing_ids) + 1) if existing_ids else 1

    item = {**payload, "id": new_id}
    routes.append(item)
    db["routes"] = routes
    _write_db(db)
    return item


@router.put("/routes/{route_id}")
@router.put("/api/routes/{route_id}")
async def update_route(route_id: str, payload: Dict[str, Any]):
    db = _read_db()
    routes = db.get("routes", [])
    found = False
    updated_item = None
    for i, r in enumerate(routes):
        if str(r.get("id")) == str(route_id):
            updated_item = {**payload, "id": r.get("id")}
            routes[i] = updated_item
            found = True
            break
    if not found:
        raise HTTPException(status_code=404, detail="Route not found")
    db["routes"] = routes
    _write_db(db)
    return updated_item


@router.delete("/routes/{route_id}")
@router.delete("/api/routes/{route_id}")
async def delete_route(route_id: str):
    db = _read_db()
    routes = db.get("routes", [])
    original_len = len(routes)
    routes = [r for r in routes if str(r.get("id")) != str(route_id)]
    if len(routes) == original_len:
        raise HTTPException(status_code=404, detail="Route not found")
    db["routes"] = routes
    _write_db(db)
    return {"success": True, "message": f"Route #{route_id} deleted"}


# ============================================================================
# /journeys ENDPOINTS (Compatible with JSON Server & FastAPI on port 8000)
# ============================================================================

@router.get("/journeys")
@router.get("/api/journeys")
async def get_all_journeys():
    db = _read_db()
    return db.get("journeys", [])


@router.get("/journeys/{journey_id}")
@router.get("/api/journeys/{journey_id}")
async def get_journey(journey_id: str):
    db = _read_db()
    journeys = db.get("journeys", [])
    for j in journeys:
        if str(j.get("id")) == str(journey_id):
            return j
    raise HTTPException(status_code=404, detail="Journey not found")


@router.post("/journeys", status_code=status.HTTP_201_CREATED)
@router.post("/api/journeys", status_code=status.HTTP_201_CREATED)
async def create_journey(payload: Dict[str, Any]):
    db = _read_db()
    journeys = db.get("journeys", [])
    existing_ids = [int(j.get("id", 0)) for j in journeys if str(j.get("id", "")).isdigit()]
    new_id = (max(existing_ids) + 1) if existing_ids else 1

    item = {**payload, "id": new_id}
    journeys.append(item)
    db["journeys"] = journeys
    _write_db(db)
    return item


@router.put("/journeys/{journey_id}")
@router.put("/api/journeys/{journey_id}")
async def update_journey(journey_id: str, payload: Dict[str, Any]):
    db = _read_db()
    journeys = db.get("journeys", [])
    found = False
    updated_item = None
    for i, j in enumerate(journeys):
        if str(j.get("id")) == str(journey_id):
            updated_item = {**payload, "id": j.get("id")}
            journeys[i] = updated_item
            found = True
            break
    if not found:
        raise HTTPException(status_code=404, detail="Journey not found")
    db["journeys"] = journeys
    _write_db(db)
    return updated_item


@router.delete("/journeys/{journey_id}")
@router.delete("/api/journeys/{journey_id}")
async def delete_journey(journey_id: str):
    db = _read_db()
    journeys = db.get("journeys", [])
    original_len = len(journeys)
    journeys = [j for j in journeys if str(j.get("id")) != str(journey_id)]
    if len(journeys) == original_len:
        raise HTTPException(status_code=404, detail="Journey not found")
    db["journeys"] = journeys
    _write_db(db)
    return {"success": True, "message": f"Journey #{journey_id} deleted"}
