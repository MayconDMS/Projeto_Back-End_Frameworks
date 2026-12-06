from functools import wraps
from secrets import compare_digest, token_urlsafe
from typing import Any, Callable, TypeVar

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from flask import current_app, g, jsonify, request, session

F = TypeVar("F", bound=Callable[..., Any])


def password_hasher() -> PasswordHasher:
    return PasswordHasher(
        time_cost=current_app.config["ARGON2_TIME_COST"],
        memory_cost=current_app.config["ARGON2_MEMORY_COST"],
        parallelism=current_app.config["ARGON2_PARALLELISM"],
        type=Type.ID,
    )


def hash_password(password: str) -> str:
    return password_hasher().hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return password_hasher().verify(password_hash, password)
    except (InvalidHashError, VerificationError, VerifyMismatchError):
        return False


def new_csrf_token() -> str:
    token = token_urlsafe(32)
    session["csrf_token"] = token
    return token


def valid_csrf_token() -> bool:
    expected = session.get("csrf_token")
    supplied = request.headers.get("X-CSRF-Token", "")
    return isinstance(expected, str) and bool(supplied) and compare_digest(expected, supplied)


def require_csrf(view: F) -> F:
    @wraps(view)
    def wrapped(*args: Any, **kwargs: Any) -> Any:
        if not valid_csrf_token():
            return jsonify(error={"code": "csrf_failed", "message": "Token CSRF ausente ou inválido."}), 403
        return view(*args, **kwargs)

    return wrapped  # type: ignore[return-value]


def require_login(view: F) -> F:
    @wraps(view)
    def wrapped(*args: Any, **kwargs: Any) -> Any:
        if g.get("current_user") is None:
            return jsonify(error={"code": "authentication_required", "message": "Autenticação necessária."}), 401
        return view(*args, **kwargs)

    return wrapped  # type: ignore[return-value]


def require_admin(view: F) -> F:
    @wraps(view)
    @require_login
    def wrapped(*args: Any, **kwargs: Any) -> Any:
        if g.current_user.role != "admin":
            return jsonify(error={"code": "permission_denied", "message": "Permissão insuficiente."}), 403
        return view(*args, **kwargs)

    return wrapped  # type: ignore[return-value]
