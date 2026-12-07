import re

from argon2 import extract_parameters

from app import create_app
from app.extensions import db
from app.models import Organization, User
from app.utils.security import hash_password, require_admin, verify_password


def csrf_headers(token):
    return {"X-CSRF-Token": token}


def register(client, token, **overrides):
    payload = {
        "name": "Maycon Silva",
        "email": "maycon@example.com",
        "password": "Correct Horse Battery 42!",
        "organizationName": "OneLog Recife",
    }
    payload.update(overrides)
    return client.post("/api/auth/register", json=payload, headers=csrf_headers(token))


def test_registration_creates_organization_admin_and_session(client, csrf_token, app):
    response = register(client, csrf_token)

    assert response.status_code == 201
    assert response.json["user"]["role"] == "admin"
    assert response.json["user"]["organization"]["name"] == "OneLog Recife"
    assert "password" not in response.json["user"]
    assert "password_hash" not in response.json["user"]
    assert response.json["csrfToken"] != csrf_token
    cookie = response.headers["Set-Cookie"]
    assert "HttpOnly" in cookie
    assert "SameSite=Lax" in cookie

    with app.app_context():
        assert Organization.query.count() == 1
        user = User.query.one()
        assert user.role == "admin"
        assert user.password_hash != "Correct Horse Battery 42!"
        assert user.password_hash.startswith("$argon2id$")
        assert user.organization.name == "OneLog Recife"


def test_login_accepts_valid_credentials_and_case_insensitive_email(client, csrf_token):
    created = register(client, csrf_token)
    token = created.json["csrfToken"]
    client.post("/api/auth/logout", headers=csrf_headers(token))
    token = client.get("/api/auth/me").json["csrfToken"]

    response = client.post(
        "/api/auth/login",
        json={"email": "MAYCON@EXAMPLE.COM", "password": "Correct Horse Battery 42!"},
        headers=csrf_headers(token),
    )

    assert response.status_code == 200
    assert response.json["user"]["email"] == "maycon@example.com"


def test_login_rejects_invalid_credentials_without_leaking_password(client, csrf_token):
    register(client, csrf_token)
    token = client.get("/api/auth/me").json["csrfToken"]

    response = client.post(
        "/api/auth/login",
        json={"email": "maycon@example.com", "password": "wrong password"},
        headers=csrf_headers(token),
    )

    assert response.status_code == 401
    assert "password" not in response.get_data(as_text=True).lower()


def test_password_hash_is_argon2id_and_verifies_password(app):
    with app.app_context():
        encoded = hash_password("password for hashing test")
        parameters = extract_parameters(encoded)

    assert encoded.startswith("$argon2id$")
    assert parameters.type.name == "ID"
    assert verify_password(encoded, "password for hashing test")
    assert not verify_password(encoded, "different password")


def test_session_persists_across_requests_and_me_returns_only_own_organization(client, csrf_token):
    register(client, csrf_token)
    response = client.get("/api/auth/me")

    assert response.status_code == 200
    assert response.json["user"]["email"] == "maycon@example.com"
    assert response.json["user"]["organization"]["name"] == "OneLog Recife"


def test_logout_clears_session_and_returns_new_csrf_token(client, csrf_token):
    created = register(client, csrf_token)
    response = client.post("/api/auth/logout", headers=csrf_headers(created.json["csrfToken"]))

    assert response.status_code == 200
    assert response.json["ok"] is True
    assert response.json["csrfToken"]
    assert client.get("/api/auth/me").json["user"] is None


def test_private_logout_requires_authentication(client, csrf_token):
    response = client.post("/api/auth/logout", headers=csrf_headers(csrf_token))

    assert response.status_code == 401


def test_mutations_require_csrf(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test",
            "email": "test@example.com",
            "password": "correct-password",
            "organizationName": "Test Org",
        },
    )
    assert response.status_code == 403


def test_cors_allows_configured_frontend_with_credentials(client):
    response = client.options(
        "/api/auth/me",
        headers={
            "Origin": "https://maycondms.github.io",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-csrf-token",
        },
    )

    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == "https://maycondms.github.io"
    assert response.headers["Access-Control-Allow-Credentials"] == "true"
    assert "X-CSRF-Token" in response.headers["Access-Control-Allow-Headers"]


def test_cors_does_not_allow_unconfigured_frontend(client):
    response = client.get(
        "/api/auth/me",
        headers={"Origin": "https://untrusted.example"},
    )

    assert "Access-Control-Allow-Origin" not in response.headers


def test_session_cookie_supports_cross_site_https(app, client):
    app.config.update(SESSION_COOKIE_SECURE=True, SESSION_COOKIE_SAMESITE="None")

    response = client.get("/api/auth/me")
    cookie = response.headers["Set-Cookie"]

    assert "HttpOnly" in cookie
    assert "Secure" in cookie
    assert "SameSite=None" in cookie


def test_production_requires_a_long_non_default_secret():
    import pytest

    for secret in ("short-secret", "replace-this-development-secret"):
        with pytest.raises(RuntimeError, match="ONELOG_SECRET_KEY"):
            create_app({"ENVIRONMENT": "production", "SECRET_KEY": secret})


def test_registration_rejects_invalid_fields_and_duplicate_email(client, csrf_token):
    invalid = register(client, csrf_token, password="short")
    assert invalid.status_code == 400

    created = register(client, csrf_token)
    duplicate = register(client, created.json["csrfToken"], organizationName="Another Org")
    assert duplicate.status_code == 409


def test_users_are_scoped_to_their_own_organization(client, csrf_token, app):
    first = register(client, csrf_token)
    first_org_id = first.json["user"]["organization"]["id"]
    token = first.json["csrfToken"]
    client.post("/api/auth/logout", headers=csrf_headers(token))
    token = client.get("/api/auth/me").json["csrfToken"]
    second = register(
        client,
        token,
        name="Second User",
        email="second@example.com",
        organizationName="Second Organization",
    )

    assert second.json["user"]["organization"]["id"] != first_org_id
    client.post("/api/auth/logout", headers=csrf_headers(second.json["csrfToken"]))
    token = client.get("/api/auth/me").json["csrfToken"]
    client.post(
        "/api/auth/login",
        json={"email": "maycon@example.com", "password": "Correct Horse Battery 42!"},
        headers=csrf_headers(token),
    )
    me = client.get("/api/auth/me").json["user"]
    assert me["organization"]["id"] == first_org_id
    assert me["organization"]["name"] != "Second Organization"

    with app.app_context():
        assert Organization.query.count() == 2
        assert db.session.get(User, me["id"]).organization_id == first_org_id


def test_viewer_cannot_pass_admin_permission_guard(app, create_user):
    viewer = create_user("Viewer", "viewer@example.com", role="viewer")
    admin = create_user("Admin", "admin@example.com", role="admin")
    with app.test_request_context("/protected"):
        from flask import g

        @require_admin
        def protected_action():
            return "allowed", 200

        g.current_user = viewer
        denied = protected_action()
        g.current_user = admin
        allowed = protected_action()

    assert denied[1] == 403
    assert allowed == ("allowed", 200)


def test_swagger_ui_and_openapi_document_only_live_auth_endpoints(client):
    ui = client.get("/apidocs/")
    spec_response = client.get("/openapi.json")

    assert ui.status_code == 200
    assert b"swagger-ui" in ui.data.lower()
    assert b"fonts.googleapis.com" not in ui.data
    assert b"/flasgger_static/swagger-ui-bundle.js" in ui.data
    for asset_path in re.findall(rb'(?:src|href)="(/flasgger_static/[^"]+)"', ui.data):
        assert client.get(asset_path.decode()).status_code == 200
    assert spec_response.status_code == 200
    specification = spec_response.get_json()
    assert specification["openapi"] == "3.0.3"
    assert set(specification["paths"]) == {
        "/api/auth/register",
        "/api/auth/login",
        "/api/auth/logout",
        "/api/auth/me",
    }
    assert "sessionCookie" in specification["components"]["securitySchemes"]
    assert "csrfToken" in specification["components"]["securitySchemes"]
    assert specification["components"]["securitySchemes"]["sessionCookie"]["in"] == "cookie"
    assert specification["components"]["securitySchemes"]["csrfToken"]["in"] == "header"
    assert specification["paths"]["/api/auth/logout"]["post"]["security"] == [
        {"sessionCookie": [], "csrfToken": []}
    ]
    assert "401" in specification["paths"]["/api/auth/login"]["post"]["responses"]
    session_schema = specification["paths"]["/api/auth/me"]["get"]["responses"]["200"]["content"]["application/json"]["schema"]
    assert session_schema["$ref"] == "#/components/schemas/AuthSession"
    assert "csrfToken" in specification["components"]["schemas"]["AuthSession"]["properties"]
