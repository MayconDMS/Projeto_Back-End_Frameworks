import os
from datetime import timedelta


class Config:
    ENVIRONMENT = os.getenv("FLASK_ENV", "development")
    SECRET_KEY = os.getenv("ONELOG_SECRET_KEY", "local-development-secret-change-before-deploy")
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///onelog.sqlite")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"connect_args": {"check_same_thread": False}}
    SESSION_COOKIE_NAME = "onelog_session"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = os.getenv("SESSION_COOKIE_SECURE", "0").lower() in {"1", "true", "yes"}
    PERMANENT_SESSION_LIFETIME = timedelta(hours=12)
    SESSION_REFRESH_EACH_REQUEST = False
    ARGON2_TIME_COST = int(os.getenv("ARGON2_TIME_COST", "3"))
    ARGON2_MEMORY_COST = int(os.getenv("ARGON2_MEMORY_COST", "65536"))
    ARGON2_PARALLELISM = int(os.getenv("ARGON2_PARALLELISM", "2"))
