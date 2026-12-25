
import hmac
import os
import secrets
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    HTTPException,
    Header,
    Request,
    Response,
    status,
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.password_reset import PasswordResetToken
from app.models.refresh_token import RefreshToken

from app.schemas.user import (
    UserCreate,
    UserResponse,
    UserLogin,
    UserUpdate,
    PasswordChange,
    Token,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)

from app.services.security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_refresh_token,
    hash_refresh_token,
    get_refresh_token_expiry,
    REFRESH_TOKEN_EXPIRE_DAYS,
)

from app.services.password_reset import (
    generate_reset_token,
    hash_reset_token,
    get_reset_token_expiry,
)

from app.services.rate_limiter import limiter
from app.dependencies.auth import get_current_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


# =====================================
# REFRESH COOKIE CONFIGURATION
# =====================================

COOKIE_NAME = "tinyquest_refresh_token"
CSRF_COOKIE_NAME = "tinyquest_csrf_token"

COOKIE_SECURE = (
    os.getenv("APP_ENV", "production").lower() == "production"
)

TRUSTED_ORIGINS = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
}


# =====================================
# CSRF / ORIGIN VALIDATION
# =====================================

def validate_request_origin(request: Request):
    """
    Reject requests containing an Origin header
    that is not in the trusted frontend allowlist.

    Requests without an Origin header remain supported
    for non-browser clients.
    """
    origin = request.headers.get("origin")

    if origin is None:
        return

    if origin.rstrip("/") not in TRUSTED_ORIGINS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Request origin is not allowed.",
        )


def generate_csrf_token() -> str:
    """Generate a cryptographically secure CSRF token."""
    return secrets.token_urlsafe(32)


def validate_csrf_token(
    csrf_cookie: str | None,
    csrf_header: str | None,
):
    """Validate the double-submit CSRF cookie and request header."""
    if (
        not csrf_cookie
        or not csrf_header
        or not hmac.compare_digest(csrf_cookie, csrf_header)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="CSRF token is missing or invalid.",
        )


# =====================================
# COOKIE HELPERS
# =====================================

def set_refresh_cookie(
    response: Response,
    token: str,
):
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path="/auth",
    )


def clear_refresh_cookie(response: Response):
    response.delete_cookie(
        key=COOKIE_NAME,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/auth",
    )


def set_csrf_cookie(response: Response, token: str):
    """Set the readable CSRF cookie used by the frontend."""
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=token,
        httponly=False,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path="/auth",
    )


def clear_csrf_cookie(response: Response):
    response.delete_cookie(
        key=CSRF_COOKIE_NAME,
        httponly=False,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/auth",
    )


# =====================================
# TOKEN HELPERS
# =====================================

def create_user_access_token(user: User) -> str:
    return create_access_token(
        data={
            "sub": str(user.id),
            "token_version": user.token_version,
        }
    )


def revoke_user_refresh_tokens(
    db: Session,
    user_id,
):
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user_id,
        RefreshToken.revoked_at.is_(None),
    ).update(
        {"revoked_at": datetime.now(timezone.utc)},
        synchronize_session=False,
    )


# =====================================
# USER REGISTRATION
# Limit: 5 requests per minute
# =====================================

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("5/minute")
def register_user(
    request: Request,
    user_data: UserCreate,
    db: Session = Depends(get_db),
):
    email = str(user_data.email).lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    new_user = User(
        name=user_data.name.strip(),
        email=email,
        hashed_password=hash_password(user_data.password),
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# =====================================
# USER LOGIN
# Limit: 5 requests per minute
# =====================================

@router.post(
    "/login",
    response_model=Token,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/minute")
def login_user(
    request: Request,
    login_data: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
):
    email = str(login_data.email).lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        login_data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_user_access_token(user)

    refresh_token = generate_refresh_token()

    refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(refresh_token),
        expires_at=get_refresh_token_expiry(),
    )

    db.add(refresh_record)
    db.commit()

    set_refresh_cookie(response, refresh_token)
    set_csrf_cookie(response, generate_csrf_token())

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


# =====================================
# REFRESH ACCESS TOKEN
# =====================================

@router.post(
    "/refresh",
    response_model=Token,
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/minute")
def refresh_access_token(
    request: Request,
    response: Response,
    refresh_token: str | None = Cookie(
        default=None,
        alias=COOKIE_NAME,
    ),
    csrf_cookie: str | None = Cookie(
        default=None,
        alias=CSRF_COOKIE_NAME,
    ),
    csrf_header: str | None = Header(
        default=None,
        alias="X-CSRF-Token",
    ),
    db: Session = Depends(get_db),
):
    validate_request_origin(request)
    validate_csrf_token(csrf_cookie, csrf_header)

    if not refresh_token:
        clear_refresh_cookie(response)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh session is missing. Please log in again.",
        )

    token_hash = hash_refresh_token(refresh_token)

    refresh_record = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_hash)
        .with_for_update()
        .first()
    )

    now = datetime.now(timezone.utc)

    if (
        not refresh_record
        or refresh_record.revoked_at is not None
        or refresh_record.expires_at <= now
    ):
        clear_refresh_cookie(response)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh session. Please log in again.",
        )

    user = db.query(User).filter(
        User.id == refresh_record.user_id
    ).first()

    if not user:
        refresh_record.revoked_at = now
        db.commit()

        clear_refresh_cookie(response)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found. Please log in again.",
        )

    refresh_record.revoked_at = now

    new_refresh_token = generate_refresh_token()

    new_refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(new_refresh_token),
        expires_at=get_refresh_token_expiry(),
    )

    db.add(new_refresh_record)
    db.commit()

    access_token = create_user_access_token(user)

    set_refresh_cookie(response, new_refresh_token)
    set_csrf_cookie(response, generate_csrf_token())

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


# =====================================
# LOGOUT
# =====================================

@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
)
def logout_user(
    request: Request,
    response: Response,
    refresh_token: str | None = Cookie(
        default=None,
        alias=COOKIE_NAME,
    ),
    csrf_cookie: str | None = Cookie(
        default=None,
        alias=CSRF_COOKIE_NAME,
    ),
    csrf_header: str | None = Header(
        default=None,
        alias="X-CSRF-Token",
    ),
    db: Session = Depends(get_db),
):
    validate_request_origin(request)
    validate_csrf_token(csrf_cookie, csrf_header)

    if refresh_token:
        token_hash = hash_refresh_token(refresh_token)

        refresh_record = db.query(RefreshToken).filter(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked_at.is_(None),
        ).first()

        if refresh_record:
            refresh_record.revoked_at = datetime.now(timezone.utc)
            db.commit()

    clear_refresh_cookie(response)
    clear_csrf_cookie(response)

    return {
        "message": "Logged out successfully."
    }


# =====================================
# GET CURRENT LOGGED-IN USER
# =====================================

@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user


# =====================================
# UPDATE CURRENT USER PROFILE
# =====================================

@router.patch(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
)
def update_me(
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    updated_name = user_data.name.strip()
    updated_email = str(user_data.email).lower()

    if len(updated_name) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Name must contain at least 2 characters.",
        )

    existing_user = db.query(User).filter(
        User.email == updated_email,
        User.id != current_user.id,
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered.",
        )

    current_user.name = updated_name
    current_user.email = updated_email

    db.commit()
    db.refresh(current_user)

    return current_user


# =====================================
# CHANGE CURRENT USER PASSWORD
# =====================================

@router.patch(
    "/change-password",
    status_code=status.HTTP_200_OK,
)
def change_password(
    password_data: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(
        password_data.current_password,
        current_user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if verify_password(
        password_data.new_password,
        current_user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password.",
        )

    current_user.hashed_password = hash_password(
        password_data.new_password
    )

    current_user.token_version += 1

    revoke_user_refresh_tokens(db, current_user.id)

    db.commit()

    return {
        "message": "Password changed successfully. Please log in again."
    }


# =====================================
# FORGOT PASSWORD
# Limit: 3 requests per hour
# =====================================

@router.post(
    "/forgot-password",
    status_code=status.HTTP_200_OK,
)
@limiter.limit("3/hour")
def forgot_password(
    request: Request,
    request_data: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    app_env = os.getenv("APP_ENV", "production").lower()

    dev_mode = (
        app_env == "development"
        and os.getenv("PASSWORD_RESET_DEV_MODE", "false").lower()
        == "true"
    )

    if not dev_mode:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset delivery is not configured.",
        )

    email = str(request_data.email).lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    generic_message = (
        "If an account exists with this email, "
        "password reset instructions have been generated."
    )

    if not user:
        return {"message": generic_message}

    now = datetime.now(timezone.utc)

    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used_at.is_(None),
    ).update(
        {"used_at": now},
        synchronize_session=False,
    )

    reset_token = generate_reset_token()

    reset_record = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_reset_token(reset_token),
        expires_at=get_reset_token_expiry(),
    )

    db.add(reset_record)
    db.commit()

    return {
        "message": generic_message,
        "dev_reset_token": reset_token,
    }


# =====================================
# RESET PASSWORD
# Limit: 5 requests per hour
# =====================================

@router.post(
    "/reset-password",
    status_code=status.HTTP_200_OK,
)
@limiter.limit("5/hour")
def reset_password(
    request: Request,
    request_data: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    token_hash = hash_reset_token(request_data.token)

    reset_record = db.query(PasswordResetToken).filter(
        PasswordResetToken.token_hash == token_hash
    ).first()

    if not reset_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token.",
        )

    now = datetime.now(timezone.utc)

    if (
        reset_record.used_at is not None
        or reset_record.expires_at <= now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token.",
        )

    user = db.query(User).filter(
        User.id == reset_record.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token.",
        )

    if verify_password(
        request_data.new_password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password.",
        )

    user.hashed_password = hash_password(
        request_data.new_password
    )

    user.token_version += 1

    revoke_user_refresh_tokens(db, user.id)

    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used_at.is_(None),
    ).update(
        {"used_at": now},
        synchronize_session=False,
    )

    db.commit()

    return {
        "message": "Password has been reset successfully. Please log in again."
    }
