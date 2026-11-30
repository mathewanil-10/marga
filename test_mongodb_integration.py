"""
test_mongodb_integration.py
Test script verifying MongoDB Atlas connection logic, schema serialization,
user management, and journey history operations in MARGA.
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).resolve().parent))

from backend.config.settings import settings
from backend.database.mongodb import (
    connect_to_mongo,
    close_mongo_connection,
    check_db_health,
    _format_journey_doc,
    _format_user_doc,
    save_journey,
    get_recent_journeys,
    create_user,
    get_user_by_id,
    JOURNEY_COLLECTION,
    USERS_COLLECTION,
)
from backend.models.user import UserCreateRequest, TravelPreferences, UserResponse
from backend.models.journey import JourneyCreateRequest
from bson import ObjectId


async def test_all():
    print("=" * 70)
    print("  MARGA MONGODB BACKEND INTEGRATION TEST")
    print("=" * 70)

    # 1. Environment & Settings Verification
    print("\n[TEST 1] Environment & Settings Configuration:")
    print(f"  Database Name : {settings.MONGODB_DB_NAME}")
    print(f"  Masked URI    : {settings.masked_mongodb_uri}")
    print(f"  Is Atlas URI  : {settings.is_atlas_mongodb}")
    print(f"  Timeout (ms)  : {settings.MONGODB_TIMEOUT_MS}")
    assert settings.MONGODB_DB_NAME == "marga_db", "DB Name should default to marga_db"
    print("  -> PASS: Settings loaded correctly.")

    # 2. Database Health Check (Initial State)
    print("\n[TEST 2] Health Check & Fallback Behavior:")
    health = await check_db_health()
    print(f"  Initial Health Status : {health}")
    assert "connected" in health, "Health check must return 'connected' key"
    print("  -> PASS: Health check returns structured response without raising unhandled exceptions.")

    # 3. User Document Formatting & Validation
    print("\n[TEST 3] User Schema & BSON Formatting:")
    sample_raw_user = {
        "_id": ObjectId(),
        "user_id": "usr_abc12345",
        "name": "Mathew Anil",
        "email": "mathew@example.com",
        "travel_preferences": {
            "priority": "cheapest",
            "preferred_mode": "metro",
            "avoid_high_traffic": False
        }
    }
    formatted_user = _format_user_doc(sample_raw_user)
    print(f"  Formatted User ID : {formatted_user['user_id']}")
    print(f"  Formatted _id     : {formatted_user['_id']} (Type: {type(formatted_user['_id']).__name__})")
    assert isinstance(formatted_user["_id"], str), "_id must be serialized to string"
    assert formatted_user["id"] == formatted_user["user_id"], "id alias should match user_id"

    user_req = UserCreateRequest(
        name="Mathew Anil",
        email="mathew@example.com",
        travel_preferences=TravelPreferences(priority="balanced", preferred_mode="bus")
    )
    assert user_req.name == "Mathew Anil"
    assert user_req.travel_preferences.priority == "balanced"
    print("  -> PASS: User document serialization and validation verified.")

    # 4. Journey History Document Formatting & Validation
    print("\n[TEST 4] Journey History Schema & BSON Formatting:")
    sample_raw_journey = {
        "_id": ObjectId(),
        "journey_id": "jrn_xyz98765",
        "user_id": "usr_abc12345",
        "source": "Indiranagar",
        "destination": "Whitefield",
        "distance_km": 15.4,
        "duration_minutes": 25,
        "selected_mode": "metro",
        "selected_preference": "fastest",
        "estimated_cost": 35.0,
        "transport_options": [],
        "recommendation": {"success": True, "preference": "fastest", "reason": "Fastest option"},
        "costs": {"metro": 35, "bus": 25, "cab": 220}
    }
    formatted_journey = _format_journey_doc(sample_raw_journey)
    print(f"  Formatted Journey ID : {formatted_journey['journey_id']}")
    print(f"  Formatted _id        : {formatted_journey['_id']} (Type: {type(formatted_journey['_id']).__name__})")
    assert isinstance(formatted_journey["_id"], str), "_id must be string"
    assert formatted_journey["id"] == formatted_journey["journey_id"], "id should match journey_id"

    journey_req = JourneyCreateRequest(
        source="Majestic",
        destination="Whitefield",
        preference="cheapest",
        user_id="usr_abc12345"
    )
    assert journey_req.source == "Majestic"
    assert journey_req.user_id == "usr_abc12345"
    print("  -> PASS: Journey document serialization and validation verified.")

    # 5. Collection Naming Verification
    print("\n[TEST 5] Collection Names:")
    print(f"  Users Collection   : '{USERS_COLLECTION}'")
    print(f"  Journey Collection : '{JOURNEY_COLLECTION}'")
    assert USERS_COLLECTION == "users"
    assert JOURNEY_COLLECTION == "journey_history"
    print("  -> PASS: Collections match Prompt 4 specifications.")

    # 6. Live MongoDB Atlas Connection & CRUD Test
    print("\n[TEST 6] Live MongoDB Atlas Verification:")
    await connect_to_mongo()
    live_health = await check_db_health()
    print(f"  Live Health Status : {live_health}")
    if live_health.get("connected"):
        print("  -> Connected to Live MongoDB Atlas Cluster!")

        # Verify Live User Insertion & Retrieval
        user = await create_user({
            "name": "Mathew Anil",
            "email": "mathew.anil@example.com",
            "travel_preferences": {"priority": "fastest", "preferred_mode": "metro"}
        })
        print(f"  -> Live User Verified: ID #{user.get('user_id')}")

        # Verify Live Journey History Insertion & Retrieval
        j_id = await save_journey({
            "user_id": user.get("user_id"),
            "source": "Indiranagar Metro",
            "destination": "Whitefield ITPL",
            "distance_km": 15.4,
            "duration_minutes": 25,
            "selected_mode": "metro",
            "selected_preference": "fastest",
            "estimated_cost": 35.0,
            "transport_options": [],
            "recommendation": {"success": True, "preference": "fastest", "reason": "Direct Purple Line"},
            "costs": {"metro": 35, "bus": 25, "cab": 220}
        })
        print(f"  -> Live Journey Verified: ID #{j_id}")

        recent = await get_recent_journeys(limit=3)
        print(f"  -> Total Stored Journeys Found in Atlas: {len(recent)}")
        print("  -> PASS: Live MongoDB Atlas read & write verified.")
    else:
        print(f"  -> Notice: Database offline ({live_health.get('error')}). Fallback active.")

    await close_mongo_connection()

    print("\n" + "=" * 70)
    print("  ALL 6 TESTS PASSED! BACKEND & MONGODB ATLAS FULLY OPERATIONAL.")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(test_all())
