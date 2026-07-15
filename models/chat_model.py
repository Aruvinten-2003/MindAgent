from datetime import datetime, timezone
from typing import Any, Dict, Optional

from bson import ObjectId


class ChatModel:
    def __init__(
        self,
        object_id: Optional[ObjectId] = None,
        user_id: Optional[ObjectId] = None,
        chat_title: str = "",
        created_at: Optional[datetime] = None,
        updated_at: Optional[datetime] = None,
    ):
        self.object_id = object_id
        self.user_id = user_id
        self.chat_title = chat_title
        self.created_at = created_at
        self.updated_at = updated_at

    @staticmethod
    def create_document(user_id: str, chat_title: str = "New chat") -> Dict[str, Any]:
        current_time = datetime.now(timezone.utc)
        return {
            "user_id": ObjectId(user_id),
            "chat_title": chat_title,
            "created_at": current_time,
            "updated_at": current_time,
        }

    @classmethod
    def from_mongo_document(cls, document: Optional[Dict[str, Any]]) -> Optional["ChatModel"]:
        if not document:
            return None

        return cls(
            object_id=document.get("_id"),
            user_id=document.get("user_id"),
            chat_title=document.get("chat_title", ""),
            created_at=document.get("created_at"),
            updated_at=document.get("updated_at"),
        )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": str(self.object_id) if self.object_id else None,
            "user_id": str(self.user_id) if self.user_id else None,
            "chat_title": self.chat_title,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

    @staticmethod
    def rename_document(new_title: str) -> Dict[str, Any]:
        return {
            "chat_title": new_title,
            "updated_at": datetime.now(timezone.utc),
        }

    @staticmethod
    def touch() -> Dict[str, Any]:
        return {
            "updated_at": datetime.now(timezone.utc),
        }

    @staticmethod
    def is_valid_id(chat_id: str) -> bool:
        return ObjectId.is_valid(chat_id)


class MongoChatDocument:
    object_id: ObjectId
    user_id: ObjectId
    chat_title: str
    created_at: datetime
    updated_at: datetime


class ChatResponse:
    id: str
    user_id: str
    chat_title: str
    created_at: datetime
    updated_at: datetime
