from datetime import datetime, timezone
from typing import Any, Dict, Literal, Optional

from bson import ObjectId


Sender = Literal["user", "agent"]


class MessageModel:
    def __init__(
        self,
        object_id: Optional[ObjectId] = None,
        chat_id: Optional[ObjectId] = None,
        user_id: Optional[ObjectId] = None,
        sender: Sender = "user",
        message: str = "",
        timestamp: Optional[datetime] = None,
    ):
        self.object_id = object_id
        self.chat_id = chat_id
        self.user_id = user_id
        self.sender = sender
        self.message = message
        self.timestamp = timestamp

    @staticmethod
    def create_document(chat_id: str, user_id: str, sender: Sender, message: str) -> Dict[str, Any]:
        return {
            "chat_id": ObjectId(chat_id),
            "user_id": ObjectId(user_id),
            "sender": sender,
            "message": message,
            "timestamp": datetime.now(timezone.utc),
        }

    @classmethod
    def from_mongo_document(cls, document: Optional[Dict[str, Any]]) -> Optional["MessageModel"]:
        if not document:
            return None

        return cls(
            object_id=document.get("_id"),
            chat_id=document.get("chat_id"),
            user_id=document.get("user_id"),
            sender=document.get("sender", "user"),
            message=document.get("message", ""),
            timestamp=document.get("timestamp"),
        )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": str(self.object_id) if self.object_id else None,
            "chat_id": str(self.chat_id) if self.chat_id else None,
            "user_id": str(self.user_id) if self.user_id else None,
            "sender": self.sender,
            "message": self.message,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
        }

    @staticmethod
    def is_valid_sender(sender: str) -> bool:
        return sender in ("user", "agent")

    @staticmethod
    def is_valid_id(message_id: str) -> bool:
        return ObjectId.is_valid(message_id)


class MongoMessageDocument:
    object_id: ObjectId
    chat_id: ObjectId
    user_id: ObjectId
    sender: Sender
    message: str
    timestamp: datetime


class MessageResponse:
    id: str
    chat_id: str
    user_id: str
    sender: str
    message: str
    timestamp: datetime
