"""MongoDB connection helper for FocusFlow Sidekick."""

from fastapi import HTTPException
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config import settings

_client: MongoClient | None = None


def get_database() -> Database:
    """Return a connected MongoDB database instance, or raise HTTP 503 with a clear message."""
    global _client
    try:
        if _client is None:
            _client = MongoClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=15000,
                connectTimeoutMS=15000,
                socketTimeoutMS=20000,
            )
        _client.admin.command("ping")
        return _client[settings.MONGODB_DB_NAME]
    except PyMongoError as exc:
        raise HTTPException(
            status_code=503,
            detail=(
                "Could not connect to MongoDB. Ensure MongoDB is running or set a valid "
                f"MONGODB_URI in backend/.env ({exc})."
            ),
        ) from exc
