from typing import Dict

from pymongo.errors import DuplicateKeyError

from database import users_collection
from models.user_model import UserModel
from utils.security import create_access_token, hash_password, verify_password


def _auth_response(user: UserModel) -> Dict:
    user_id = str(user.object_id)
    return {
        "success": True,
        "token": create_access_token(user_id),
        "user": user.to_public_dict(),
    }


def register_user(username: str, email: str, password: str) -> Dict:
    normalized_email = email.strip().lower()

    if users_collection.find_one({"email": normalized_email}):
        raise ValueError("An account with this email already exists.")

    document = UserModel.create_document(
        username=username.strip(),
        email=normalized_email,
        password_hash=hash_password(password),
    )

    try:
        result = users_collection.insert_one(document)
    except DuplicateKeyError as error:
        raise ValueError("An account with this email already exists.") from error

    user = UserModel.from_mongo_document({**document, "_id": result.inserted_id})
    return _auth_response(user)


def login_user(email: str, password: str) -> Dict:
    normalized_email = email.strip().lower()
    document = users_collection.find_one({"email": normalized_email})

    if not document or not verify_password(password, document.get("password_hash", "")):
        raise ValueError("Invalid email or password.")

    user = UserModel.from_mongo_document(document)
    return _auth_response(user)

