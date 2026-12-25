
import hashlib
import secrets

from datetime import datetime, timedelta, timezone


RESET_TOKEN_EXPIRY_MINUTES = 10


def generate_reset_token() -> str:
    """Generate a cryptographically secure reset token."""
    return secrets.token_urlsafe(48)


def hash_reset_token(token: str) -> str:
    """Hash the token before storing it in the database."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_reset_token_expiry() -> datetime:
    """Return the token expiry timestamp."""
    return datetime.now(timezone.utc) + timedelta(
        minutes=RESET_TOKEN_EXPIRY_MINUTES
    )
