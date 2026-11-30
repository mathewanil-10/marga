from datetime import datetime, timezone
import logging
from typing import Any, Dict, List, Optional
import uuid
from bson import ObjectId
import certifi
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo.errors import PyMongoError

from ..config.settings import settings

logger = logging.getLogger("marga.database")

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None

# Collection Names
JOURNEY_COLLECTION = "journey_history"
USERS_COLLECTION = "users"
LEGACY_JOURNEY_COLLECTION = "journeys"


def get_client() -> Optional[AsyncIOMotorClient]:
    """Retrieve active AsyncIOMotorClient instance."""
    return _client


def get_db() -> Optional[AsyncIOMotorDatabase]:
    """Retrieve active AsyncIOMotorDatabase instance."""
    return _db


async def connect_to_mongo():
    """
    Establish asynchronous connection to MongoDB / MongoDB Atlas.
    Configures TLS/SSL certificates using certifi and sets appropriate timeouts.
    Verifies connection via 'ping' command.
    """
    global _client, _db
    try:
        masked_uri = settings.masked_mongodb_uri
        logger.info(f"Connecting to MongoDB ({masked_uri}) database: {settings.MONGODB_DB_NAME}...")

        client_kwargs: Dict[str, Any] = {
            "serverSelectionTimeoutMS": settings.MONGODB_TIMEOUT_MS,
            "connectTimeoutMS": settings.MONGODB_TIMEOUT_MS,
        }

        # If MongoDB Atlas (SRV or mongodb.net) or TLS requested, configure certifi CA file
        if settings.is_atlas_mongodb or "tls=true" in settings.MONGODB_URI.lower() or "ssl=true" in settings.MONGODB_URI.lower():
            client_kwargs["tlsCAFile"] = certifi.where()

        _client = AsyncIOMotorClient(settings.MONGODB_URI, **client_kwargs)
        _db = _client[settings.MONGODB_DB_NAME]

        # Verify connection with ping
        await _client.admin.command("ping")
        logger.info(f"Successfully connected to MongoDB database: {settings.MONGODB_DB_NAME}")

        # Ensure indexes in background
        await _ensure_indexes()

    except Exception as exc:
        logger.warning(
            f"MongoDB connection failed: {exc}. "
            "MARGA backend will continue to operate with graceful database fallback."
        )
        _db = None


async def _ensure_indexes():
    """Create essential indexes on collections for optimized querying."""
    if _db is None:
        return
    try:
        # Users indexes
        users_col = _db[USERS_COLLECTION]
        await users_col.create_index("user_id", unique=True, sparse=True)
        await users_col.create_index("email", unique=True, sparse=True)

        # Journey History indexes
        journey_col = _db[JOURNEY_COLLECTION]
        await journey_col.create_index("journey_id", unique=True, sparse=True)
        await journey_col.create_index([("created_at", -1)])
        await journey_col.create_index([("timestamp", -1)])
        await journey_col.create_index("user_id")

        logger.info("MongoDB indexes verified for 'users' and 'journey_history' collections.")
    except Exception as exc:
        logger.warning(f"Notice: Failed to initialize indexes (may already exist or insufficient privileges): {exc}")


async def close_mongo_connection():
    """Close MongoDB connection pool on application shutdown."""
    global _client, _db
    if _client:
        logger.info("Closing MongoDB connection pool...")
        _client.close()
        _client = None
        _db = None
        logger.info("MongoDB connection closed.")


async def check_db_health() -> Dict[str, Any]:
    """Check MongoDB health status for /api/health."""
    if _client is None:
        return {"connected": False, "status": "disconnected"}
    try:
        await _client.admin.command("ping")
        return {
            "connected": True,
            "status": "healthy",
            "database": settings.MONGODB_DB_NAME,
            "is_atlas": settings.is_atlas_mongodb
        }
    except Exception as exc:
        return {"connected": False, "status": "unhealthy", "error": str(exc)}


# ==============================================================================
# JOURNEY HISTORY CRUD OPERATIONS
# ==============================================================================

def _format_journey_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Helper to ensure ObjectId and datetimes are serialized to JSON-safe strings."""
    if "_id" in doc:
        doc["_id"] = str(doc["_id"])
    if "journey_id" not in doc:
        doc["journey_id"] = doc.get("id") or doc.get("_id")
    if "id" not in doc:
        doc["id"] = doc["journey_id"]
    if "created_at" in doc and hasattr(doc["created_at"], "isoformat"):
        doc["created_at"] = doc["created_at"].isoformat()
    if "timestamp" in doc and hasattr(doc["timestamp"], "isoformat"):
        doc["timestamp"] = doc["timestamp"].isoformat()
    return doc


async def save_journey(journey_data: Dict[str, Any]) -> Optional[str]:
    """
    Save journey details into MongoDB 'journey_history' collection.
    Ensures journey_id is assigned and timestamps are set.
    """
    if _db is None:
        logger.warning("MongoDB not connected. Journey not persisted to DB.")
        return None

    try:
        data = dict(journey_data)
        if "journey_id" not in data or not data["journey_id"]:
            data["journey_id"] = f"jrn_{uuid.uuid4().hex[:12]}"
        if "id" not in data:
            data["id"] = data["journey_id"]

        now = datetime.now(timezone.utc)
        if "created_at" not in data:
            data["created_at"] = now
        if "timestamp" not in data:
            data["timestamp"] = now

        collection = _db[JOURNEY_COLLECTION]
        await collection.insert_one(data)
        return data["journey_id"]
    except PyMongoError as err:
        logger.error(f"Failed to persist journey in MongoDB: {err}")
        return None
    except Exception as exc:
        logger.error(f"Unexpected error while saving journey: {exc}")
        return None


async def get_recent_journeys(limit: int = 10, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Retrieve recently planned journeys sorted by created_at/timestamp descending.
    Optionally filters by user_id.
    """
    if _db is None:
        logger.warning("MongoDB not connected. Returning empty journey history.")
        return []

    try:
        collection = _db[JOURNEY_COLLECTION]
        query: Dict[str, Any] = {}
        if user_id:
            query["user_id"] = user_id

        cursor = collection.find(query).sort([("created_at", -1), ("timestamp", -1)]).limit(limit)
        results = []
        async for doc in cursor:
            results.append(_format_journey_doc(doc))

        # If empty, check legacy 'journeys' collection for backwards compatibility
        if not results and not user_id:
            legacy_col = _db[LEGACY_JOURNEY_COLLECTION]
            legacy_cursor = legacy_col.find().sort("timestamp", -1).limit(limit)
            async for doc in legacy_cursor:
                results.append(_format_journey_doc(doc))

        return results
    except PyMongoError as err:
        logger.error(f"Failed to fetch recent journeys from MongoDB: {err}")
        return []
    except Exception as exc:
        logger.error(f"Unexpected error fetching recent journeys: {exc}")
        return []


async def get_journey_by_id(journey_id: str) -> Optional[Dict[str, Any]]:
    """
    Retrieve a single journey by its journey_id or MongoDB _id.
    """
    if _db is None:
        return None

    try:
        collection = _db[JOURNEY_COLLECTION]
        # Try finding by journey_id, id, or ObjectId
        query: Dict[str, Any] = {"$or": [{"journey_id": journey_id}, {"id": journey_id}]}
        if ObjectId.is_valid(journey_id):
            query["$or"].append({"_id": ObjectId(journey_id)})

        doc = await collection.find_one(query)
        if not doc:
            # Check legacy collection
            legacy_col = _db[LEGACY_JOURNEY_COLLECTION]
            doc = await legacy_col.find_one(query)

        return _format_journey_doc(doc) if doc else None
    except Exception as exc:
        logger.error(f"Error fetching journey #{journey_id}: {exc}")
        return None


async def delete_journey(journey_id: str) -> bool:
    """
    Delete a journey from the journey_history collection.
    """
    if _db is None:
        return False

    try:
        collection = _db[JOURNEY_COLLECTION]
        query: Dict[str, Any] = {"$or": [{"journey_id": journey_id}, {"id": journey_id}]}
        if ObjectId.is_valid(journey_id):
            query["$or"].append({"_id": ObjectId(journey_id)})

        result = await collection.delete_one(query)
        return result.deleted_count > 0
    except Exception as exc:
        logger.error(f"Error deleting journey #{journey_id}: {exc}")
        return False


# ==============================================================================
# USERS CRUD OPERATIONS
# ==============================================================================

def _format_user_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Helper to ensure user documents are JSON-safe."""
    if "_id" in doc:
        doc["_id"] = str(doc["_id"])
    if "user_id" not in doc:
        doc["user_id"] = doc.get("id") or doc.get("_id")
    if "id" not in doc:
        doc["id"] = doc["user_id"]
    if "created_at" in doc and hasattr(doc["created_at"], "isoformat"):
        doc["created_at"] = doc["created_at"].isoformat()
    return doc


async def create_user(user_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Create a new user in the 'users' collection.
    Fields: user_id, name, email, created_at, travel_preferences
    """
    if _db is None:
        logger.warning("MongoDB not connected. User not persisted.")
        return None

    try:
        collection = _db[USERS_COLLECTION]
        email = user_data.get("email", "").strip().lower()

        # Check for existing user by email
        existing = await collection.find_one({"email": email})
        if existing:
            return _format_user_doc(existing)

        data = dict(user_data)
        data["email"] = email
        if "user_id" not in data or not data["user_id"]:
            data["user_id"] = f"usr_{uuid.uuid4().hex[:10]}"
        if "id" not in data:
            data["id"] = data["user_id"]
        if "created_at" not in data:
            data["created_at"] = datetime.now(timezone.utc)
        if "travel_preferences" not in data or data["travel_preferences"] is None:
            data["travel_preferences"] = {
                "priority": "cheapest",
                "preferred_mode": None,
                "avoid_high_traffic": False
            }

        await collection.insert_one(data)
        return _format_user_doc(data)
    except Exception as exc:
        logger.error(f"Failed to create user: {exc}")
        return None


async def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    """
    Fetch user by user_id or ObjectId.
    """
    if _db is None:
        return None

    try:
        collection = _db[USERS_COLLECTION]
        query: Dict[str, Any] = {"$or": [{"user_id": user_id}, {"id": user_id}]}
        if ObjectId.is_valid(user_id):
            query["$or"].append({"_id": ObjectId(user_id)})

        doc = await collection.find_one(query)
        return _format_user_doc(doc) if doc else None
    except Exception as exc:
        logger.error(f"Error fetching user #{user_id}: {exc}")
        return None


async def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    """
    Fetch user by email address.
    """
    if _db is None:
        return None

    try:
        collection = _db[USERS_COLLECTION]
        doc = await collection.find_one({"email": email.strip().lower()})
        return _format_user_doc(doc) if doc else None
    except Exception as exc:
        logger.error(f"Error fetching user with email {email}: {exc}")
        return None


async def get_all_users(limit: int = 50) -> List[Dict[str, Any]]:
    """
    List all registered users.
    """
    if _db is None:
        return []

    try:
        collection = _db[USERS_COLLECTION]
        cursor = collection.find().sort("created_at", -1).limit(limit)
        results = []
        async for doc in cursor:
            results.append(_format_user_doc(doc))
        return results
    except Exception as exc:
        logger.error(f"Error listing users: {exc}")
        return []


async def update_user(user_id: str, update_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Update user profile or travel preferences.
    """
    if _db is None:
        return None

    try:
        collection = _db[USERS_COLLECTION]
        query: Dict[str, Any] = {"$or": [{"user_id": user_id}, {"id": user_id}]}
        if ObjectId.is_valid(user_id):
            query["$or"].append({"_id": ObjectId(user_id)})

        # Disallow changing user_id or _id
        safe_updates = {k: v for k, v in update_data.items() if k not in ("_id", "user_id", "id", "created_at")}

        if not safe_updates:
            doc = await collection.find_one(query)
            return _format_user_doc(doc) if doc else None

        await collection.update_one(query, {"$set": safe_updates})
        updated = await collection.find_one(query)
        return _format_user_doc(updated) if updated else None
    except Exception as exc:
        logger.error(f"Error updating user #{user_id}: {exc}")
        return None
