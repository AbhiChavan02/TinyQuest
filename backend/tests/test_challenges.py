
def register_and_login(client, email):
    """Register a user and return their authenticated headers."""

    register_response = client.post(
        "/auth/register",
        json={
            "name": "Challenge Test User",
            "email": email,
            "password": "TestPassword123",
        },
    )

    assert register_response.status_code in (200, 201), (
        f"Registration failed: {register_response.text}"
    )

    login_response = client.post(
        "/auth/login",
        json={
            "email": email,
            "password": "TestPassword123",
        },
    )

    assert login_response.status_code == 200, (
        f"Login failed: {login_response.text}"
    )

    access_token = login_response.json()["access_token"]

    return {
        "Authorization": f"Bearer {access_token}"
    }


def create_test_challenge(client, headers):
    """Create and return a sample challenge."""

    response = client.post(
        "/challenges",
        headers=headers,
        json={
            "title": "Learn Python",
            "description": "Complete Python fundamentals",
            "duration": 30,
            "progress": 20,
        },
    )

    assert response.status_code == 201, response.text

    return response.json()["challenge"]


def test_create_challenge(client):
    headers = register_and_login(
        client,
        "createchallenge@example.com",
    )

    response = client.post(
        "/challenges",
        headers=headers,
        json={
            "title": "Learn Python",
            "description": "Complete Python fundamentals",
            "duration": 30,
            "progress": 20,
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["message"] == "Challenge created successfully"
    assert data["challenge"]["title"] == "Learn Python"
    assert data["challenge"]["duration"] == 30
    assert data["challenge"]["progress"] == 20


def test_get_all_challenges(client):
    headers = register_and_login(
        client,
        "getallchallenges@example.com",
    )

    create_test_challenge(client, headers)

    response = client.get(
        "/challenges",
        headers=headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Learn Python"


def test_get_single_challenge(client):
    headers = register_and_login(
        client,
        "getsinglechallenge@example.com",
    )

    challenge = create_test_challenge(client, headers)

    response = client.get(
        f"/challenges/{challenge['id']}",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == challenge["id"]
    assert response.json()["title"] == "Learn Python"


def test_update_challenge(client):
    headers = register_and_login(
        client,
        "updatechallenge@example.com",
    )

    challenge = create_test_challenge(client, headers)

    response = client.put(
        f"/challenges/{challenge['id']}",
        headers=headers,
        json={
            "title": "Master Python",
            "description": "Complete advanced Python",
            "duration": 60,
            "progress": 50,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["message"] == "Challenge updated successfully"
    assert data["challenge"]["title"] == "Master Python"
    assert data["challenge"]["duration"] == 60
    assert data["challenge"]["progress"] == 50


def test_delete_challenge(client):
    headers = register_and_login(
        client,
        "deletechallenge@example.com",
    )

    challenge = create_test_challenge(client, headers)

    response = client.delete(
        f"/challenges/{challenge['id']}",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["message"] == "Challenge deleted successfully"

    get_response = client.get(
        f"/challenges/{challenge['id']}",
        headers=headers,
    )

    assert get_response.status_code == 404


def test_challenge_requires_authentication(client):
    response = client.get("/challenges")

    assert response.status_code == 401


def test_challenge_validation(client):
    headers = register_and_login(
        client,
        "validationchallenge@example.com",
    )

    # Title is shorter than the required minimum of 3 characters.
    response = client.post(
        "/challenges",
        headers=headers,
        json={
            "title": "AI",
            "description": "Invalid title",
            "duration": 30,
            "progress": 20,
        },
    )

    assert response.status_code == 422

    # Duration cannot exceed 365 days.
    response = client.post(
        "/challenges",
        headers=headers,
        json={
            "title": "Learn Python",
            "description": "Invalid duration",
            "duration": 400,
            "progress": 20,
        },
    )

    assert response.status_code == 422


def test_user_cannot_access_another_users_challenge(client):
    # Register and authenticate the first user.
    user_a_headers = register_and_login(
        client,
        "challengeusera@example.com",
    )

    challenge = create_test_challenge(
        client,
        user_a_headers,
    )

    # Register and authenticate a different user.
    user_b_headers = register_and_login(
        client,
        "challengeuserb@example.com",
    )

    challenge_id = challenge["id"]

    # User B should not see User A's challenges.
    response = client.get(
        "/challenges",
        headers=user_b_headers,
    )

    assert response.status_code == 200
    assert response.json() == []

    # User B should not be able to retrieve User A's challenge.
    response = client.get(
        f"/challenges/{challenge_id}",
        headers=user_b_headers,
    )

    assert response.status_code == 404

    # User B should not be able to update User A's challenge.
    response = client.put(
        f"/challenges/{challenge_id}",
        headers=user_b_headers,
        json={
            "title": "Unauthorized Update",
            "description": "Should not be allowed",
            "duration": 10,
            "progress": 100,
        },
    )

    assert response.status_code == 404

    # User B should not be able to delete User A's challenge.
    response = client.delete(
        f"/challenges/{challenge_id}",
        headers=user_b_headers,
    )

    assert response.status_code == 404

    # Confirm User A's challenge still exists.
    response = client.get(
        f"/challenges/{challenge_id}",
        headers=user_a_headers,
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Learn Python"
