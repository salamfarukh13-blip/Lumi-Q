import os
from typing import Optional

from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

_client: Optional[MongoClient] = None
_database: Optional[Database] = None


def connect_database() -> Database:
    """Connect to Atlas using backend/.env; never embed credentials in source."""
    global _client, _database

    uri = os.getenv("MONGODB_URI", "").strip()
    database_name = os.getenv("MONGODB_DATABASE", "lumiq").strip() or "lumiq"

    if not uri:
        raise RuntimeError("MONGODB_URI is missing from backend/.env")

    client = MongoClient(uri, serverSelectionTimeoutMS=8000)
    client.admin.command("ping")

    _client = client
    _database = client[database_name]
    _database.users.create_index("email", unique=True)
    _database.products.create_index([("is_active", 1), ("category", 1)])
    _database.products.create_index("created_at")
    _database.scans.create_index([("user_id", 1), ("created_at", -1)])
    return _database


def get_database() -> Database:
    if _database is None:
        raise RuntimeError("MongoDB is not connected")
    return _database


def database_is_connected() -> bool:
    return _database is not None


def close_database() -> None:
    global _client, _database
    if _client is not None:
        _client.close()
    _client = None
    _database = None
