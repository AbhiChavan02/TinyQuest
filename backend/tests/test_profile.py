
def register_user(client, email):
    return client.post(
        "/auth/register",
        json={
            "name": "Test User",
            "email": email,
            "password": "TestPassword123",
        },
    )


def login_user(client, email, password="TestPassword123"):
    response = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )

    assert response.status_code == 200
    return response.json()["access_token"]


def auth_headers(access_token):
    return {"Authorization": f"Bearer {access_token}"}


# =====================================
# PROFILE TESTS
# =====================================

def test_get_current_user_profile(client):
    email = "getprofile@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    response = client.get(
        "/auth/me",
        headers=auth_headers(access_token),
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Test User"
    assert response.json()["email"] == email
    assert "id" in response.json()


def test_update_user_profile(client):
    email = "updateprofile@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    response = client.patch(
        "/auth/me",
        headers=auth_headers(access_token),
        json={
            "name": "Updated User",
            "email": "updated@example.com",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated User"
    assert response.json()["email"] == "updated@example.com"


def test_update_profile_with_duplicate_email(client):
    register_user(client, "firstprofile@example.com")
    register_user(client, "secondprofile@example.com")

    access_token = login_user(client, "firstprofile@example.com")

    response = client.patch(
        "/auth/me",
        headers=auth_headers(access_token),
        json={
            "name": "First User",
            "email": "secondprofile@example.com",
        },
    )

    assert response.status_code == 409


def test_update_profile_with_invalid_name(client):
    email = "invalidname@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    response = client.patch(
        "/auth/me",
        headers=auth_headers(access_token),
        json={
            "name": "A",
            "email": email,
        },
    )

    assert response.status_code == 422


# =====================================
# CHANGE PASSWORD TESTS
# =====================================

def test_change_password_successfully(client):
    email = "changepassword@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    response = client.patch(
        "/auth/change-password",
        headers=auth_headers(access_token),
        json={
            "current_password": "TestPassword123",
            "new_password": "NewPassword123",
        },
    )

    assert response.status_code == 200

    new_login = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": "NewPassword123",
        },
    )

    assert new_login.status_code == 200

    old_login = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": "TestPassword123",
        },
    )

    assert old_login.status_code == 401


def test_change_password_with_wrong_current_password(client):
    email = "wrongcurrentpassword@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    response = client.patch(
        "/auth/change-password",
        headers=auth_headers(access_token),
        json={
            "current_password": "WrongPassword123",
            "new_password": "NewPassword123",
        },
    )

    assert response.status_code == 400


def test_change_password_to_same_password(client):
    email = "samepassword@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    response = client.patch(
        "/auth/change-password",
        headers=auth_headers(access_token),
        json={
            "current_password": "TestPassword123",
            "new_password": "TestPassword123",
        },
    )

    assert response.status_code == 400


def test_old_access_token_invalid_after_password_change(client):
    email = "oldaccesstoken@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    change_response = client.patch(
        "/auth/change-password",
        headers=auth_headers(access_token),
        json={
            "current_password": "TestPassword123",
            "new_password": "NewPassword123",
        },
    )

    assert change_response.status_code == 200

    profile_response = client.get(
        "/auth/me",
        headers=auth_headers(access_token),
    )

    assert profile_response.status_code == 401


def test_old_refresh_token_invalid_after_password_change(client):
    email = "oldrefreshtoken@example.com"
    register_user(client, email)

    access_token = login_user(client, email)

    old_refresh_token = client.cookies.get(
        "tinyquest_refresh_token"
    )
    csrf_token = client.cookies.get(
        "tinyquest_csrf_token"
    )

    assert old_refresh_token
    assert csrf_token

    change_response = client.patch(
        "/auth/change-password",
        headers=auth_headers(access_token),
        json={
            "current_password": "TestPassword123",
            "new_password": "NewPassword123",
        },
    )

    assert change_response.status_code == 200

    # Send a valid CSRF pair so the request reaches
    # the revoked refresh-token validation.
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
