from datetime import datetime, timezone

from bson import ObjectId
from flask import Blueprint, jsonify, request

from database import chats_collection, messages_collection, users_collection
from models.chat_model import ChatModel
from models.message_model import MessageModel
from models.user_model import UserModel
from services.ai_agent import generate_agent_reply
from utils.security import decode_access_token, get_bearer_token


chat_bp = Blueprint("chat", __name__, url_prefix="/api/chat")


def _title_from_message(message: str) -> str:
    clean = " ".join(message.strip().split())
    if not clean:
        return "New chat"
    return clean[:34] + "..." if len(clean) > 34 else clean


def _get_or_create_demo_user_id() -> str:
    document = users_collection.find_one({"email": "demo@call-agent.local"})
    if document:
        return str(document["_id"])

    demo = UserModel.create_document(
        username="demo",
        email="demo@call-agent.local",
        password_hash="local-demo-account",
    )
    result = users_collection.insert_one(demo)
    return str(result.inserted_id)


def _current_user_id() -> str:
    token = get_bearer_token(request.headers.get("Authorization", ""))
    payload = decode_access_token(token) if token else None
    user_id = payload.get("sub") if payload else None

    if user_id and ObjectId.is_valid(user_id):
        return user_id

    return _get_or_create_demo_user_id()


def _get_or_create_chat(chat_id: str, user_id: str, message: str):
    user_object_id = ObjectId(user_id)

    if chat_id and ObjectId.is_valid(chat_id):
        existing = chats_collection.find_one({
            "_id": ObjectId(chat_id),
            "user_id": user_object_id,
        })
        if existing:
            return existing

    document = ChatModel.create_document(
        user_id=user_id,
        chat_title=_title_from_message(message),
    )
    result = chats_collection.insert_one(document)
    return {**document, "_id": result.inserted_id}


@chat_bp.post("/send")
def send_message():
    data = request.get_json(silent=True) or {}
    message = str(data.get("message", "")).strip()

    if not message:
        return jsonify({"success": False, "error": "Message is required."}), 400

    user_id = _current_user_id()
    chat = _get_or_create_chat(str(data.get("chat_id", "")), user_id, message)
    chat_id = str(chat["_id"])

    user_message = MessageModel.create_document(
        chat_id=chat_id,
        user_id=user_id,
        sender="user",
        message=message,
    )
    messages_collection.insert_one(user_message)

    reply = generate_agent_reply(message)
    agent_message = MessageModel.create_document(
        chat_id=chat_id,
        user_id=user_id,
        sender="agent",
        message=reply,
    )
    result = messages_collection.insert_one(agent_message)

    chats_collection.update_one(
        {"_id": ObjectId(chat_id)},
        {"$set": {"updated_at": datetime.now(timezone.utc)}},
    )

    return jsonify({
        "success": True,
        "chat_id": chat_id,
        "reply": reply,
        "message_id": str(result.inserted_id),
    })


@chat_bp.get("/history")
def chat_history():
    user_id = _current_user_id()
    documents = chats_collection.find(
        {"user_id": ObjectId(user_id)}
    ).sort("updated_at", -1)
    chats = [
        ChatModel.from_mongo_document(document).to_dict()
        for document in documents
    ]
    return jsonify({"success": True, "chats": chats})


@chat_bp.get("/<chat_id>/messages")
def chat_messages(chat_id: str):
    if not ObjectId.is_valid(chat_id):
        return jsonify({"success": False, "error": "Invalid chat id."}), 400

    user_id = _current_user_id()
    chat = chats_collection.find_one({
        "_id": ObjectId(chat_id),
        "user_id": ObjectId(user_id),
    })

    if not chat:
        return jsonify({"success": False, "error": "Chat not found."}), 404

    documents = messages_collection.find(
        {"chat_id": ObjectId(chat_id), "user_id": ObjectId(user_id)}
    ).sort("timestamp", 1)
    messages = [
        MessageModel.from_mongo_document(document).to_dict()
        for document in documents
    ]

    return jsonify({
        "success": True,
        "chat": ChatModel.from_mongo_document(chat).to_dict(),
        "messages": messages,
    })

