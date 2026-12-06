import re
from typing import Any

from flask import Blueprint, g, jsonify, request, session
from sqlalchemy.exc import IntegrityError
from flasgger import swag_from

from app.extensions import db
from app.models import Organization, User
from app.utils.security import hash_password, new_csrf_token, require_csrf, require_login, verify_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ALLOWED_FIELDS = {"name", "email", "password", "organizationName"}
ERROR_RESPONSE = {
    "content": {
        "application/json": {
            "schema": {"$ref": "#/components/schemas/ErrorResponse"},
        }
    }
}


def _documented_error(description: str) -> dict[str, Any]:
    return {"description": description, **ERROR_RESPONSE}


def _json_body() -> dict[str, Any] | None:
    if not request.is_json:
        return None
    payload = request.get_json(silent=True)
    return payload if isinstance(payload, dict) else None


def _error(code: str, message: str, status: int) -> tuple[Any, int]:
    return jsonify(error={"code": code, "message": message}), status


def _required_string(payload: dict[str, Any], key: str, maximum: int) -> str | None:
    value = payload.get(key)
    if not isinstance(value, str):
        return None
    value = value.strip()
    if not value or len(value) > maximum:
        return None
    return value


def _session_response(user: User, status: int = 200) -> tuple[Any, int]:
    session.clear()
    session.permanent = True
    session["user_id"] = user.id
    csrf_token = new_csrf_token()
    return jsonify(user=user.to_dict(), csrfToken=csrf_token), status


@auth_bp.post("/register")
@require_csrf
@swag_from(
    {
        "tags": ["Autenticação"],
        "summary": "Criar conta e organização",
        "description": "Cria um usuário e uma organização em uma transação. O criador recebe o perfil `admin` e entra na sessão. Requer o token CSRF obtido em `GET /api/auth/me`; não requer sessão autenticada.",
        "security": [{"csrfToken": []}],
        "parameters": [
            {
                "in": "header",
                "name": "X-CSRF-Token",
                "required": True,
                "schema": {"type": "string"},
                "description": "Token retornado por GET /api/auth/me.",
            }
        ],
        "requestBody": {
            "required": True,
            "content": {
                "application/json": {
                    "schema": {
                        "type": "object",
                        "required": ["name", "email", "password", "organizationName"],
                        "properties": {
                            "name": {"type": "string", "maxLength": 120, "example": "Maria Silva"},
                            "email": {"type": "string", "format": "email", "maxLength": 254, "example": "maria@example.com"},
                            "password": {"type": "string", "format": "password", "minLength": 8, "maxLength": 256},
                            "organizationName": {"type": "string", "maxLength": 120, "example": "OneLog Recife"},
                        },
                    }
                }
            },
        },
        "responses": {
            "201": {
                "description": "Conta criada, sessão autenticada e organização criada.",
                "content": {
                    "application/json": {
                        "schema": {"$ref": "#/components/schemas/AuthSession"},
                        "example": {
                            "user": {
                                "id": 1,
                                "name": "Maria Silva",
                                "email": "maria@example.com",
                                "role": "admin",
                                "organization": {"id": 1, "name": "OneLog Recife"},
                            },
                            "csrfToken": "token-csrf-rotacionado",
                        }
                    }
                },
            },
            "400": _documented_error("JSON, campos, e-mail ou senha inválidos."),
            "403": _documented_error("Token CSRF ausente ou inválido."),
            "409": _documented_error("E-mail já cadastrado."),
        },
    }
)
def register() -> tuple[Any, int]:
    payload = _json_body()
    if payload is None or set(payload) - ALLOWED_FIELDS:
        return _error("invalid_request", "Envie um objeto JSON com os campos permitidos.", 400)

    name = _required_string(payload, "name", 120)
    email = _required_string(payload, "email", 254)
    password = payload.get("password")
    organization_name = _required_string(payload, "organizationName", 120)
    if name is None or email is None or organization_name is None:
        return _error("invalid_fields", "Nome, e-mail e organização são obrigatórios.", 400)
    normalized_email = email.casefold()
    if not EMAIL_PATTERN.fullmatch(normalized_email):
        return _error("invalid_email", "Informe um e-mail válido.", 400)
    if not isinstance(password, str) or not 8 <= len(password) <= 256:
        return _error("invalid_password", "A senha deve conter entre 8 e 256 caracteres.", 400)
    if User.query.filter_by(email=normalized_email).first() is not None:
        return _error("email_already_registered", "Não foi possível cadastrar esse e-mail.", 409)

    organization = Organization(name=organization_name)
    user = User(
        name=name,
        email=normalized_email,
        password_hash=hash_password(password),
        role="admin",
        organization=organization,
    )
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return _error("email_already_registered", "Não foi possível cadastrar esse e-mail.", 409)

    return _session_response(user, 201)


@auth_bp.post("/login")
@require_csrf
@swag_from(
    {
        "tags": ["Autenticação"],
        "summary": "Iniciar sessão",
        "description": "Autentica por e-mail e senha, rotaciona o token CSRF e define o cookie HttpOnly. Não requer sessão autenticada.",
        "security": [{"csrfToken": []}],
        "parameters": [
            {
                "in": "header",
                "name": "X-CSRF-Token",
                "required": True,
                "schema": {"type": "string"},
                "description": "Token retornado por GET /api/auth/me.",
            }
        ],
        "requestBody": {
            "required": True,
            "content": {
                "application/json": {
                    "schema": {
                        "type": "object",
                        "required": ["email", "password"],
                        "properties": {
                            "email": {"type": "string", "format": "email", "example": "maria@example.com"},
                            "password": {"type": "string", "format": "password"},
                        },
                    }
                }
            },
        },
        "responses": {
            "200": {
                "description": "Sessão iniciada; retorna usuário público e novo token CSRF.",
                "content": {"application/json": {"schema": {"$ref": "#/components/schemas/AuthSession"}}},
            },
            "400": _documented_error("Corpo JSON inválido."),
            "401": _documented_error("Credenciais inválidas."),
            "403": _documented_error("Token CSRF ausente ou inválido."),
        },
    }
)
def login() -> tuple[Any, int]:
    payload = _json_body()
    if payload is None or set(payload) - {"email", "password"}:
        return _error("invalid_request", "Envie um objeto JSON com e-mail e senha.", 400)

    email = _required_string(payload, "email", 254)
    password = payload.get("password")
    if email is None or not EMAIL_PATTERN.fullmatch(email):
        return _error("invalid_credentials", "E-mail ou senha inválidos.", 401)
    if not isinstance(password, str) or not password or len(password) > 256:
        return _error("invalid_credentials", "E-mail ou senha inválidos.", 401)

    user = User.query.filter_by(email=email.casefold()).first()
    if user is None or not verify_password(user.password_hash, password):
        return _error("invalid_credentials", "E-mail ou senha inválidos.", 401)
    return _session_response(user)


@auth_bp.post("/logout")
@require_csrf
@require_login
@swag_from(
    {
        "tags": ["Autenticação"],
        "summary": "Encerrar sessão",
        "description": "Requer a sessão atual e o token CSRF. Invalida o cookie de sessão e retorna um token CSRF novo para uma sessão anônima.",
        "security": [{"sessionCookie": [], "csrfToken": []}],
        "parameters": [
            {
                "in": "header",
                "name": "X-CSRF-Token",
                "required": True,
                "schema": {"type": "string"},
                "description": "Token CSRF atual, retornado por GET /api/auth/me.",
            }
        ],
        "responses": {
            "200": {
                "description": "Sessão encerrada.",
                "content": {"application/json": {"schema": {"$ref": "#/components/schemas/LogoutResponse"}}},
            },
            "401": _documented_error("Sessão não autenticada."),
            "403": _documented_error("Token CSRF ausente ou inválido."),
        },
    }
)
def logout() -> tuple[Any, int]:
    session.clear()
    session.permanent = True
    csrf_token = new_csrf_token()
    return jsonify(ok=True, csrfToken=csrf_token), 200


@auth_bp.get("/me")
@swag_from(
    {
        "tags": ["Autenticação"],
        "summary": "Consultar sessão atual",
        "description": "Endpoint público. Retorna `user: null` quando não há sessão válida. Sempre fornece um token CSRF para operações mutáveis; não exige autenticação.",
        "security": [],
        "responses": {
            "200": {
                "description": "Estado da sessão e token CSRF.",
                "content": {
                    "application/json": {
                        "schema": {"$ref": "#/components/schemas/AuthSession"},
                        "examples": {
                            "authenticated": {
                                "value": {
                                    "user": {
                                        "id": 1,
                                        "name": "Maria Silva",
                                        "email": "maria@example.com",
                                        "role": "admin",
                                        "organization": {"id": 1, "name": "OneLog Recife"},
                                    },
                                    "csrfToken": "token-csrf",
                                }
                            },
                            "anonymous": {"value": {"user": None, "csrfToken": "token-csrf"}},
                        }
                    }
                },
            }
        },
    }
)
def me() -> tuple[Any, int]:
    csrf_token = session.get("csrf_token")
    if not isinstance(csrf_token, str):
        csrf_token = new_csrf_token()
    user = g.get("current_user")
    return jsonify(user=user.to_dict() if user is not None else None, csrfToken=csrf_token), 200
