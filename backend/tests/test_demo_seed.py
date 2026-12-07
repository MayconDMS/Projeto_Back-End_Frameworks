import pytest
from argon2 import extract_parameters

from app.extensions import db
from app.models import Category, Organization, Product, User
from scripts.seed_demo import DEMO_ORGANIZATION, DEMO_USERS, PRODUCTS, seed_demo
from app.utils.security import verify_password


def test_demo_seed_is_repeatable_and_creates_both_roles(app):
    with app.app_context():
        assert seed_demo() == (2, 12, 8)
        assert seed_demo() == (2, 0, 0)

        organization = Organization.query.filter_by(name=DEMO_ORGANIZATION).one()
        users = User.query.filter_by(organization_id=organization.id).order_by(User.email).all()
        assert [(user.email, user.role) for user in users] == [
            ("admin@demo.onelog.local", "admin"),
            ("viewer@demo.onelog.local", "viewer"),
        ]
        assert all(extract_parameters(user.password_hash).type.name == "ID" for user in users)
        assert all(
            product.category.organization_id == organization.id
            for product in Product.query.filter_by(organization_id=organization.id)
        )
        assert Category.query.filter_by(organization_id=organization.id).count() == 12
        assert Product.query.filter_by(organization_id=organization.id).count() == len(PRODUCTS)
        assert {product.sku for product in Product.query.filter_by(organization_id=organization.id)} == {
            product[0] for product in PRODUCTS
        }


def test_demo_accounts_can_log_in_with_the_documented_roles(client, app):
    with app.app_context():
        seed_demo()

    csrf_token = client.get("/api/auth/me").json["csrfToken"]
    for fixture in DEMO_USERS:
        response = client.post(
            "/api/auth/login",
            json={"email": fixture["email"], "password": fixture["password"]},
            headers={"X-CSRF-Token": csrf_token},
        )
        assert response.status_code == 200
        assert response.json["user"]["role"] == fixture["role"]

        with app.app_context():
            user = User.query.filter_by(email=fixture["email"]).one()
            assert verify_password(user.password_hash, fixture["password"])

        logout = client.post(
            "/api/auth/logout",
            headers={"X-CSRF-Token": response.json["csrfToken"]},
        )
        assert logout.status_code == 200
        csrf_token = logout.json["csrfToken"]


def test_demo_seed_refreshes_fixture_data_without_resetting_password(app):
    with app.app_context():
        seed_demo()
        organization = Organization.query.filter_by(name=DEMO_ORGANIZATION).one()
        admin = User.query.filter_by(email=DEMO_USERS[0]["email"]).one()
        original_hash = admin.password_hash

        product = Product.query.filter_by(organization_id=organization.id, sku="EQP-0142").one()
        product.quantity = 999
        admin.name = "Changed locally"
        db.session.commit()

        seed_demo()

        assert product.quantity == 24
        assert admin.name == DEMO_USERS[0]["name"]
        assert admin.password_hash == original_hash


def test_demo_seed_refuses_production(app):
    with app.app_context():
        app.config["ENVIRONMENT"] = "production"

        with pytest.raises(RuntimeError, match="cannot run in production"):
            seed_demo()

        assert Organization.query.count() == 0


def test_demo_seed_does_not_reassign_an_existing_account(app):
    with app.app_context():
        other_org = Organization(name="Another organization")
        db.session.add(other_org)
        db.session.flush()
        db.session.add(
            User(
                name="Existing account",
                email=DEMO_USERS[0]["email"],
                password_hash="$argon2id$v=19$m=65536,t=3,p=2$placeholder$placeholder",
                role="admin",
                organization=other_org,
            )
        )
        db.session.commit()

        with pytest.raises(RuntimeError, match="already belongs to another organization"):
            seed_demo()

        assert Organization.query.count() == 1
