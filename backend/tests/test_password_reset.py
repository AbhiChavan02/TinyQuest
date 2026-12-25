
from datetime import datetime, timedelta, timezone

import app.routers.auth as auth_router


def register_user(client, email):
    """Register a test user."""

    response = client.post(
        "/auth/register",
        json={
            "name": "Password Reset User",
            "email": email,
            "password": "OldPassword123",
        },
    )

    assert response.status_code == 201, response.text


def login_user(client, email, password):
    """Log in and return the response."""

    return client.post(
        "/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )


def request_reset_token(client, email):
    """Request a password reset token."""

    response = client.post(
        "/auth/forgot-password",
        json={"email": email},
    )

    assert response.status_code == 200, response.text
    assert "dev_reset_token" in response.json(), response.json()

    return response.json()["dev_reset_token"]


def test_forgot_password_for_registered_user(client):
    email = "forgotregistered@example.com"

    register_user(client, email)

    response = client.post(
        "/auth/forgot-password",
        json={"email": email},
    )

    assert response.status_code == 200

    data = response.json()

    assert "message" in data
    assert "dev_reset_token" in data
    assert len(data["dev_reset_token"]) >= 32


def test_forgot_password_for_unregistered_user(client):
    response = client.post(
        "/auth/forgot-password",
        json={"email": "unknownuser@example.com"},
    )

    assert response.status_code == 200

    data = response.json()

    assert "message" in data
    assert "dev_reset_token" not in data


def test_successful_password_reset(client):
    email = "successfulreset@example.com"

    register_user(client, email)

    # Log in before resetting the password.
    old_login_response = login_user(
        client,
        email,
        "OldPassword123",
    )

    assert old_login_response.status_code == 200

    old_access_token = old_login_response.json()["access_token"]

    # Save the original refresh token before subsequent logins.
    old_refresh_token = old_login_response.cookies.get(
        "tinyquest_refresh_token"
    )

    assert old_refresh_token is not None

    reset_token = request_reset_token(client, email)

    reset_response = client.post(
        "/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "NewPassword123",
        },
    )

    assert reset_response.status_code == 200

    assert reset_response.json()["message"] == (
        "Password has been reset successfully. Please log in again."
    )

    # New password should work.
    new_login_response = login_user(
        client,
        email,
        "NewPassword123",
    )

    assert new_login_response.status_code == 200

    # Old password should no longer work.
    old_password_response = login_user(
        client,
        email,
        "OldPassword123",
    )

    assert old_password_response.status_code == 401

    # Previously issued access token should be invalidated.
    me_response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {old_access_token}"
        },
    )

    assert me_response.status_code == 401

    # The original refresh token must also be invalidated.
    # Send a valid CSRF pair so the request reaches token validation.
    csrf_token = client.cookies.get("tinyquest_csrf_token")
    assert csrf_token

    refresh_response = client.post(
        "/auth/refresh",
        cookies={
            "tinyquest_refresh_token": old_refresh_token,
            "tinyquest_csrf_token": csrf_token,
        },
        headers={
            "X-CSRF-Token": csrf_token,
        },
    )

    assert refresh_response.status_code == 401


def test_reset_password_with_invalid_token(client):
    response = client.post(
        "/auth/reset-password",
        json={
            "token": "x" * 48,
            "new_password": "NewPassword123",
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "Invalid or expired reset token."
    )


def test_reset_password_with_expired_token(client, monkeypatch):
    email = "expiredreset@example.com"

    register_user(client, email)

    # Make newly generated reset tokens already expired.
    monkeypatch.setattr(
        auth_router,
        "get_reset_token_expiry",
        lambda: datetime.now(timezone.utc) - timedelta(minutes=1),
    )

    reset_token = request_reset_token(client, email)

    response = client.post(
        "/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "NewPassword123",
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "Invalid or expired reset token."
    )


def test_reset_token_cannot_be_reused(client):
    email = "reusedreset@example.com"

    register_user(client, email)

    reset_token = request_reset_token(client, email)

    first_response = client.post(
        "/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "NewPassword123",
        },
    )

    assert first_response.status_code == 200

    # Reusing the same token must fail.
    second_response = client.post(
        "/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "AnotherPassword123",
        },
    )

    assert second_response.status_code == 400

    assert second_response.json()["detail"] == (
        "Invalid or expired reset token."
    )


def test_reset_password_with_same_password(client):
    email = "samepasswordreset@example.com"

    register_user(client, email)

    reset_token = request_reset_token(client, email)

    response = client.post(
        "/auth/reset-password",
        json={
            "token": reset_token,
            "new_password": "OldPassword123",
        },
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "New password must be different from current password."
    )


def test_new_reset_request_invalidates_previous_token(client):
    email = "multiple-reset@example.com"

    register_user(client, email)

    first_token = request_reset_token(client, email)

    second_token = request_reset_token(client, email)

    # The first token should no longer be valid.
    first_response = client.post(
        "/auth/reset-password",
        json={
            "token": first_token,
            "new_password": "FirstNewPassword123",
        },
    )

    assert first_response.status_code == 400

    # The newest token should still work.
    second_response = client.post(
        "/auth/reset-password",
        json={
            "token": second_token,
            "new_password": "SecondNewPassword123",
        },
    )

    assert second_response.status_code == 200
