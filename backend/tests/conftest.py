
import os

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

# Load environment variables before importing the application.
load_dotenv()

import app.models
from app.database import Base, get_db
from app.services.rate_limiter import limiter
from main import app


TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL")
DATABASE_URL = os.getenv("DATABASE_URL")

if not TEST_DATABASE_URL:
    raise RuntimeError("TEST_DATABASE_URL is missing from .env")

if TEST_DATABASE_URL == DATABASE_URL:
    raise RuntimeError(
        "Test database cannot be the development database"
    )


test_engine = create_engine(TEST_DATABASE_URL)

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autocommit=False,
    autoflush=False,
)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    Base.metadata.create_all(bind=test_engine)

    yield

    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


@pytest.fixture()
def client():
    # Reset rate-limit counters before every test.
    limiter.reset()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(
        app,
        base_url="https://testserver",
    ) as test_client:
        yield test_client

    app.dependency_overrides.clear()
