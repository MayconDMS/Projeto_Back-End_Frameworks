from pathlib import Path
from typing import Any

from flasgger import Swagger
from flask import Flask, g, jsonify, request, session
from werkzeug.exceptions import HTTPException

from app.config import Config
from app.extensions import db, migrate
from app.models import User
from app.routes.auth import auth_bp


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)
    if (
        not app.config.get("TESTING")
        and app.config.get("ENVIRONMENT") == "production"
        and (
            app.config["SECRET_KEY"]
            in {
                "local-development-secret-change-before-deploy",
                "replace-this-development-secret",
            }
            or len(app.config["SECRET_KEY"]) < 32
        )
    ):
        raise RuntimeError("Set a random ONELOG_SECRET_KEY of at least 32 characters in production.")

    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    db.init_app(app)
    migrate.init_app(app, db)
    Swagger(
        app,
        config={
            "headers": [],
            "specs": [
                {
                    "endpoint": "openapi",
                    "route": "/openapi.json",
                    "rule_filter": lambda rule: rule.rule.startswith("/api/"),
                    "model_filter": lambda tag: True,
                }
            ],
            "static_url_path": "/flasgger_static",
            "swagger_ui": True,
            "specs_route": "/apidocs/",
        },
        template={
            "openapi": "3.0.3",
            "info": {
                "title": "OneLog API",
                "description": "API inicial de autenticação do OneLog. Os dados privados são autenticados por cookie de sessão HttpOnly; não há Bearer nem JWT.",
                "version": "1.0.0",
            },
            "servers": [{"url": "/"}],
            "components": {
                "securitySchemes": {
                    "sessionCookie": {
                        "type": "apiKey",
                        "in": "cookie",
                        "name": "onelog_session",
                        "description": "Cookie de sessão HttpOnly definido pelo backend. Em /apidocs/ na mesma origem, o navegador o envia automaticamente.",
                    },
                    "csrfToken": {
                        "type": "apiKey",
                        "in": "header",
                        "name": "X-CSRF-Token",
                        "description": "Token CSRF obtido por GET /api/auth/me. Informe-o para POST de cadastro, login e logout.",
                    },
                },
                "schemas": {
                    "OrganizationSummary": {
                        "type": "object",
                        "required": ["id", "name"],
                        "properties": {
                            "id": {"type": "integer", "example": 1},
                            "name": {"type": "string", "example": "OneLog Recife"},
                        },
                    },
                    "PublicUser": {
                        "type": "object",
                        "required": ["id", "name", "email", "role", "organization"],
                        "properties": {
                            "id": {"type": "integer", "example": 1},
                            "name": {"type": "string", "example": "Maria Silva"},
                            "email": {"type": "string", "format": "email", "example": "maria@example.com"},
                            "role": {"type": "string", "enum": ["admin", "viewer"]},
                            "organization": {"$ref": "#/components/schemas/OrganizationSummary"},
                        },
                    },
                    "AuthSession": {
                        "type": "object",
                        "required": ["user", "csrfToken"],
                        "properties": {
                            "user": {
                                "type": "object",
                                "nullable": True,
                                "properties": {
                                    "id": {"type": "integer"},
                                    "name": {"type": "string"},
                                    "email": {"type": "string", "format": "email"},
                                    "role": {"type": "string", "enum": ["admin", "viewer"]},
                                    "organization": {"$ref": "#/components/schemas/OrganizationSummary"},
                                },
                            },
                            "csrfToken": {"type": "string"},
                        },
                    },
                    "LogoutResponse": {
                        "type": "object",
                        "required": ["ok", "csrfToken"],
                        "properties": {
                            "ok": {"type": "boolean", "example": True},
                            "csrfToken": {"type": "string"},
                        },
                    },
                    "ErrorResponse": {
                        "type": "object",
                        "required": ["error"],
                        "properties": {
                            "error": {
                                "type": "object",
                                "required": ["code", "message"],
                                "properties": {
                                    "code": {"type": "string", "example": "invalid_request"},
                                    "message": {"type": "string", "example": "E-mail ou senha inválidos."},
                                },
                            }
                        },
                    },
                },
            },
        },
    )

    @app.before_request
    def load_current_user() -> None:
        user_id = session_user_id()
        g.current_user = db.session.get(User, user_id) if user_id is not None else None
        if user_id is not None and g.current_user is None:
            session.clear()

    @app.after_request
    def prevent_sensitive_response_caching(response: Any) -> Any:
        if request_path_is_auth(response):
            response.headers["Cache-Control"] = "no-store"
        if request.path.startswith("/apidocs/") or request.path == "/openapi.json":
            response.headers["Cache-Control"] = "no-store"
        origin = request.headers.get("Origin")
        response.headers.add("Vary", "Origin")
        if origin in app.config["CORS_ALLOWED_ORIGINS"]:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-CSRF-Token"
            response.headers["Access-Control-Max-Age"] = "600"
        return response

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException) -> tuple[Any, int]:
        return jsonify(error={"code": error.name.lower().replace(" ", "_"), "message": error.description}), error.code or 500

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception) -> tuple[Any, int]:
        app.logger.error("Unhandled API error", exc_info=(type(error), error, error.__traceback__))
        return jsonify(error={"code": "internal_server_error", "message": "Erro interno do servidor."}), 500

    app.register_blueprint(auth_bp)
    return app


def session_user_id() -> int | None:
    from flask import session

    value = session.get("user_id")
    return value if isinstance(value, int) else None


def request_path_is_auth(response: Any) -> bool:
    if request.path.startswith("/api/auth/"):
        response.headers.add("Vary", "Cookie")
        return True
    return False
