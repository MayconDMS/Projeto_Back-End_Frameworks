import os
from datetime import timedelta


environment = os.getenv("FLASK_ENV", "development")


def normalize_database_url(database_url: str) -> str:
    if database_url.startswith("postgres://"):
        return database_url.replace("postgres://", "postgresql+psycopg://", 1)
    if database_url.startswith("postgresql://"):
        return database_url.replace("postgresql://", "postgresql+psycopg://", 1)
    return database_url


database_url = normalize_database_url(os.getenv("DATABASE_URL", "sqlite:///onelog.sqlite"))


class Config:
    ENVIRONMENT = environment
    SECRET_KEY = os.getenv("ONELOG_SECRET_KEY", "local-development-secret-change-before-deploy")
    SQLALCHEMY_DATABASE_URI = database_url
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"pool_pre_ping": True}
        if database_url.startswith(("postgresql://", "postgresql+"))
        else {"connect_args": {"check_same_thread": False}}
    )
    SESSION_COOKIE_NAME = "onelog_session"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.getenv(
        "SESSION_COOKIE_SAMESITE", "None" if environment == "production" else "Lax"
    )
    SESSION_COOKIE_SECURE = os.getenv(
        "SESSION_COOKIE_SECURE", "1" if environment == "production" else "0"
    ).lower() in {"1", "true", "yes"}
    PERMANENT_SESSION_LIFETIME = timedelta(hours=12)
    SESSION_REFRESH_EACH_REQUEST = False
    CORS_ALLOWED_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in os.getenv("FRONTEND_ORIGINS", "").split(",")
        if origin.strip()
    ]
    ARGON2_TIME_COST = int(os.getenv("ARGON2_TIME_COST", "3"))
    ARGON2_MEMORY_COST = int(os.getenv("ARGON2_MEMORY_COST", "65536"))
    ARGON2_PARALLELISM = int(os.getenv("ARGON2_PARALLELISM", "2"))
