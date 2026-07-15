from bson import ObjectId
from flask import Blueprint, jsonify, request

from database import users_collection
from models.user_model import UserModel
from schemas.user_schema import UserSettingsRequestSchema
from services.memory_service import save_user_settings
from utils.security import decode_access_token, get_bearer_token
from utils.validators import load_json


user_bp = Blueprint("user", __name__, url_prefix="/api")


def _authenticated_user_id():
    token = get_bearer_token(request.headers.get("Authorization", ""))
    payload = decode_access_token(token) if token else None
    user_id = payload.get("sub") if payload else None

    if not user_id or not ObjectId.is_valid(user_id):
        return None

    return user_id


@user_bp.get("/profile")
def profile():
    user_id = _authenticated_user_id()
    if not user_id:
        return jsonify({"success": False, "error": "Authentication required."}), 401

    document = users_collection.find_one({"_id": ObjectId(user_id)})
    user = UserModel.from_mongo_document(document)
    if not user:
        return jsonify({"success": False, "error": "User not found."}), 404

    return jsonify({"success": True, "user": user.to_public_dict()})


@user_bp.post("/settings")
def settings():
    user_id = _authenticated_user_id()
    if not user_id:
        return jsonify({"success": False, "error": "Authentication required."}), 401

    try:
        data = load_json(UserSettingsRequestSchema(), request)
        save_user_settings(user_id, data)
    except ValueError as error:
        return jsonify({"success": False, "error": str(error)}), 400

    return jsonify({
        "success": True,
        "message": "Settings saved successfully.",
    })

