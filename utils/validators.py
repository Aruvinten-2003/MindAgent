from typing import Any, Dict

from flask import Request
from marshmallow import Schema, ValidationError


def load_json(schema: Schema, request: Request) -> Dict[str, Any]:
    data = request.get_json(silent=True) or {}
    try:
        return schema.load(data)
    except ValidationError as error:
        first_error = next(iter(error.messages.values()))
        if isinstance(first_error, list) and first_error:
            message = first_error[0]
        else:
            message = "Invalid request data."
        raise ValueError(message) from error

