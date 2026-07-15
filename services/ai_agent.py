import os


def _local_reply(message: str) -> str:
    text = message.lower()

    if "mongodb" in text or "database" in text:
        return (
            "MongoDB is connected through database.py. This project stores users, "
            "chats, messages, and agent memory in separate collections."
        )

    if "python" in text or "flask" in text:
        return (
            "The Flask backend uses routes for API endpoints, services for business "
            "logic, models for MongoDB documents, and schemas for validation."
        )

    if "api key" in text or "openai" in text:
        return (
            "Add your API key to the .env file as OPENAI_API_KEY. Then connect the "
            "real model call inside backend/services/ai_agent.py."
        )

    return "I received your message. The backend is running and saved this chat in MongoDB."


def generate_agent_reply(message: str) -> str:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()

    if not api_key:
        return _local_reply(message)

    # Keep this backend runnable before the OpenAI SDK is installed/configured.
    # Replace this block with your real API call after adding OPENAI_API_KEY.
    return _local_reply(message)

