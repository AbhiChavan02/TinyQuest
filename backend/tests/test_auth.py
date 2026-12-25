
def register_user(client, email="testuser@example.com"):
    return client.post(
        "/auth/register",
        json={
            "name": "Test User",
            "email": email,
            "password": "TestPassword123",
        },
    )


def get_csrf_headers(client):
    csrf_token = client.cookies.get("tinyquest_csrf_token")
    assert csrf_token, "CSRF cookie was not set"

    return {
        "X-CSRF-Token": csrf_token,
    }


# =====================================
# REGISTRATION TESTS
# =====================================

def test_user_registration(client):
    response = register_user(client)

    assert response.status_code == 201
    assert response.json()["name"] == "Test User"
    assert response.json()["email"] == "testuser@example.com"
    assert "id" in response.json()


def test_duplicate_email_registration(client):
    email = "duplicate@example.com"

    first_response = register_user(client, email)
    second_response = register_user(client, email)

    assert first_response.status_code == 201
    assert second_response.status_code == 409


# =====================================
# LOGIN TESTS
# =====================================

def test_user_login(client):
    register_user(client, "loginuser@example.com")

    response = client.post(
        "/auth/login",
        json={
            "email": "loginuser@example.com",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"
    assert "tinyquest_refresh_token" in response.cookies
    assert "tinyquest_csrf_token" in response.cookies


def test_login_with_incorrect_password(client):
    register_user(client, "wrongpassword@example.com")

    response = client.post(
        "/auth/login",
        json={
            "email": "wrongpassword@example.com",
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_current_user_with_invalid_token(client):
    response = client.get(
        "/auth/me",
        headers={
            "Authorization": "Bearer invalid_test_token"
        },
    )

    assert response.status_code == 401


# =====================================
# REFRESH TOKEN TESTS
# =====================================

def test_refresh_token_rotation(client):
    register_user(client, "refreshuser@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "refreshuser@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    old_refresh_token = login_response.cookies.get(
        "tinyquest_refresh_token"
    )
    old_csrf_token = client.cookies.get("tinyquest_csrf_token")

    assert old_refresh_token
    assert old_csrf_token

    refresh_response = client.post(
        "/auth/refresh",
        headers=get_csrf_headers(client),
    )

    assert refresh_response.status_code == 200
    assert "access_token" in refresh_response.json()

    new_refresh_token = refresh_response.cookies.get(
        "tinyquest_refresh_token"
    )
    new_csrf_token = refresh_response.cookies.get(
        "tinyquest_csrf_token"
    )

    assert new_refresh_token
    assert new_refresh_token != old_refresh_token

    assert new_csrf_token
    assert new_csrf_token != old_csrf_token


def test_refresh_without_cookie(client):
    # Supply a valid CSRF token but no refresh cookie.
    csrf_token = "test-csrf-token"
    client.cookies.set(
        "tinyquest_csrf_token",
        csrf_token,
        path="/auth",
    )

    response = client.post(
        "/auth/refresh",
        headers={
            "X-CSRF-Token": csrf_token,
        },
    )

    assert response.status_code == 401


def test_refresh_rejects_missing_csrf_token(client):
    register_user(client, "missingcsrf@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "missingcsrf@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    response = client.post("/auth/refresh")

    assert response.status_code == 403
    assert response.json()["detail"] == "CSRF token is missing or invalid."


def test_refresh_rejects_mismatched_csrf_token(client):
    register_user(client, "mismatchcsrf@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "mismatchcsrf@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    response = client.post(
        "/auth/refresh",
        headers={
            "X-CSRF-Token": "incorrect-csrf-token",
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "CSRF token is missing or invalid."


# =====================================
# LOGOUT TESTS
# =====================================

def test_logout(client):
    register_user(client, "logoutuser@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "logoutuser@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    logout_response = client.post(
        "/auth/logout",
        headers=get_csrf_headers(client),
    )

    assert logout_response.status_code == 200
    assert logout_response.json()["message"] == "Logged out successfully."

    assert "tinyquest_refresh_token" not in logout_response.cookies
    assert "tinyquest_csrf_token" not in logout_response.cookies


def test_refresh_after_logout(client):
    register_user(client, "revokeduser@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "revokeduser@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    old_refresh_token = client.cookies.get(
        "tinyquest_refresh_token"
    )

    logout_response = client.post(
        "/auth/logout",
        headers=get_csrf_headers(client),
    )

    assert logout_response.status_code == 200

    # Restore the old refresh cookie only for this test.
    # The database record must still be revoked.
    client.cookies.set(
        "tinyquest_refresh_token",
        old_refresh_token,
        path="/auth",
    )

    # Supply a valid CSRF pair to reach refresh-token validation.
    csrf_token = "test-csrf-token"
    client.cookies.set(
        "tinyquest_csrf_token",
        csrf_token,
        path="/auth",
    )

    refresh_response = client.post(
        "/auth/refresh",
        headers={
            "X-CSRF-Token": csrf_token,
        },
    )

    assert refresh_response.status_code == 401


def test_logout_rejects_missing_csrf_token(client):
    register_user(client, "logoutmissingcsrf@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "logoutmissingcsrf@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    response = client.post("/auth/logout")

    assert response.status_code == 403
    assert response.json()["detail"] == "CSRF token is missing or invalid."


# =====================================
# CSRF / ORIGIN VALIDATION TESTS
# =====================================

def test_refresh_rejects_untrusted_origin(client):
    register_user(client, "csrfrefresh@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "csrfrefresh@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    response = client.post(
        "/auth/refresh",
        headers={
            "Origin": "https://malicious.example",
            **get_csrf_headers(client),
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Request origin is not allowed."


def test_logout_rejects_untrusted_origin(client):
    register_user(client, "csrflogout@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "csrflogout@example.com",
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200

    response = client.post(
        "/auth/logout",
        headers={
            "Origin": "https://malicious.example",
            **get_csrf_headers(client),
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Request origin is not allowed."

    # The rejected logout must not revoke the refresh session.
    refresh_response = client.post(
        "/auth/refresh",
        headers=get_csrf_headers(client),
    )

    assert refresh_response.status_code == 200
