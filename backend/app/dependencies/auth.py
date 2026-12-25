
from uuid import UUID

import jwt

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.services.security import decode_access_token


# Bearer token authentication
bearer_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication session. Please log in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # Decode JWT token
        payload = decode_access_token(credentials.credentials)

        # Extract user ID
        user_id = payload.get("sub")

        if not user_id:
            raise credentials_exception

        user_uuid = UUID(user_id)

        # Extract token version
        token_version = payload.get("token_version")

        if (
            isinstance(token_version, bool)
            or not isinstance(token_version, int)
        ):
            raise credentials_exception

    except (
        jwt.InvalidTokenError,
        ValueError,
        TypeError,
        AttributeError,
    ):
        raise credentials_exception

    # Find authenticated user
    user = db.query(User).filter(
        User.id == user_uuid
    ).first()

    if user is None:
        raise credentials_exception

    # Validate JWT token version
    if user.token_version != token_version:
        raise credentials_exception

    return user
