import pytest

from app import create_app
from app.extensions import db
from app.models import Organization, User


@pytest.fixture
def app(tmp_path):
    app = create_app(
        {
            "TESTING": True,
            "SECRET_KEY": "test-secret-key",
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{tmp_path / 'test.sqlite'}",
            "ARGON2_TIME_COST": 1,
            "ARGON2_MEMORY_COST": 8192,
            "ARGON2_PARALLELISM": 1,
            "SESSION_COOKIE_SECURE": False,
            "CORS_ALLOWED_ORIGINS": ["https://maycondms.github.io"],
        }
    )
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def csrf_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 200
    return response.json["csrfToken"]


@pytest.fixture
def create_user(app):
    def create(name: str, email: str, role: str = "viewer") -> User:
        with app.app_context():
            organization = Organization(name=f"{name} Organization")
            user = User(
                name=name,
                email=email,
                role=role,
                password_hash="$argon2id$v=19$m=65536,t=3,p=2$placeholder$placeholder",
                organization=organization,
            )
            db.session.add(user)
            db.session.commit()
            db.session.refresh(user)
            return user

    return create
