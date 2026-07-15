from datetime import datetime, timezone
from typing import Any, Dict, Optional

from bson import ObjectId


class UserModel:
    def __init__(
        self,
        object_id: Optional[ObjectId] = None,
        username: str = "",
        email: str = "",
        password_hash: str = "",
        role: str = "user",
        created_at: Optional[datetime] = None,
    ):
        self.object_id = object_id
        self.username = username
        self.email = email
        self.password_hash = password_hash
        self.role = role
        self.created_at = created_at

    @staticmethod
    def create_document(username: str, email: str, password_hash: str, role: str = "user") -> Dict[str, Any]:
        return {
            "username": username,
            "email": email,
            "password_hash": password_hash,
            "role": role,
            "created_at": datetime.now(timezone.utc),
        }

    @classmethod
    def from_mongo_document(cls, document: Optional[Dict[str, Any]]) -> Optional["UserModel"]:
        if not document:
            return None

        return cls(
            object_id=document.get("_id"),
            username=document.get("username", ""),
            email=document.get("email", ""),
            password_hash=document.get("password_hash", ""),
            role=document.get("role", "user"),
            created_at=document.get("created_at"),
        )

    def to_public_dict(self) -> Dict[str, Any]:
        return {
            "id": str(self.object_id) if self.object_id else None,
            "username": self.username,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    @staticmethod
    def is_valid_id(user_id: str) -> bool:
        return ObjectId.is_valid(user_id)


class MongoUserDocument:
    object_id: ObjectId
    username: str
    email: str
    password_hash: str
    role: str
    created_at: datetime


class PublicUserResponse:
    id: str
    username: str
    email: str
    role: str
    created_at: datetime
