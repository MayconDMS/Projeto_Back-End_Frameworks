from sqlalchemy import create_engine

from app.config import normalize_database_url


def test_postgres_urls_use_the_installed_psycopg_driver():
    assert normalize_database_url("postgres://user:pass@host/db") == (
        "postgresql+psycopg://user:pass@host/db"
    )
    assert normalize_database_url("postgresql://user:pass@host/db") == (
        "postgresql+psycopg://user:pass@host/db"
    )

    engine = create_engine(normalize_database_url("postgres://user:pass@host/db"))
    assert engine.dialect.name == "postgresql"
    engine.dispose()
