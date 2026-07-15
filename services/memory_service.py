from datetime import datetime, timezone
from typing import Dict

from bson import ObjectId

from database import agent_memory_collection, settings_collection


def save_user_settings(user_id: str, settings: Dict) -> Dict:
    now = datetime.now(timezone.utc)
    document = {
        "user_id": ObjectId(user_id),
        "settings": settings,
        "updated_at": now,
    }
    settings_collection.update_one(
        {"user_id": ObjectId(user_id)},
        {"$set": document, "$setOnInsert": {"created_at": now}},
        upsert=True,
    )
    return document


def save_memory_item(user_id: str, key: str, value: str) -> Dict:
    now = datetime.now(timezone.utc)
    document = {
        "user_id": ObjectId(user_id),
        "key": key,
        "value": value,
        "updated_at": now,
    }
    agent_memory_collection.update_one(
        {"user_id": ObjectId(user_id), "key": key},
        {"$set": document, "$setOnInsert": {"created_at": now}},
        upsert=True,
    )
    return document

