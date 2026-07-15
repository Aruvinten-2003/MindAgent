from flask import Blueprint, jsonify, request

from schemas.auth_schema import LoginRequestSchema, RegisterRequestSchema
from services.auth_service import login_user, register_user
from utils.validators import load_json


auth_bp = Blueprint("auth", __name__, url_prefix="/api")


@auth_bp.post("/register")
def register():
    try:
        data = load_json(RegisterRequestSchema(), request)
        response = register_user(
            username=data["username"],
            email=data["email"],
            password=data["password"],
        )
        return jsonify(response), 201
    except ValueError as error:
        return jsonify({"success": False, "error": str(error)}), 400


@auth_bp.post("/login")
def login():
    try:
        data = load_json(LoginRequestSchema(), request)
        return jsonify(login_user(email=data["email"], password=data["password"]))
    except ValueError as error:
        return jsonify({"success": False, "error": str(error)}), 401

