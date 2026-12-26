import os
import re
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, field_validator
from pwdlib import PasswordHash
from pymongo.errors import DuplicateKeyError

from app.database import get_database

router = APIRouter()
bearer_scheme = HTTPBearer(auto_error=False)
password_hasher = PasswordHash.recommended()


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters.")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Enter a valid email address.")
        return value


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class ProfileUpdateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters.")
        return value


def _jwt_settings() -> tuple[str, str, int]:
    secret = os.getenv("JWT_SECRET_KEY", "").strip()
    if len(secret) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured. Set JWT_SECRET_KEY to a random value of at least 32 characters.",
        )
    algorithm = os.getenv("JWT_ALGORITHM", "HS256").strip() or "HS256"
    expiry = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    return secret, algorithm, max(5, min(expiry, 60 * 24 * 7))


def _create_access_token(user_id: str) -> str:
    secret, algorithm, expiry = _jwt_settings()
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": user_id, "iat": now, "exp": now + timedelta(minutes=expiry), "type": "access"},
        secret,
        algorithm=algorithm,
    )


def _public_user(user: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(user["_id"]),
        "name": user.get("name", ""),
        "email": user.get("email", ""),
        "created_at": user.get("created_at"),
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Please log in to continue.")

    secret, algorithm, _ = _jwt_settings()
    try:
        payload = jwt.decode(
            credentials.credentials,
            secret,
            algorithms=[algorithm],
            options={"require": ["sub", "exp", "iat"]},
        )
        user_id = payload.get("sub")
        if payload.get("type") != "access" or not isinstance(user_id, str) or not ObjectId.is_valid(user_id):
            raise jwt.InvalidTokenError("Invalid token subject")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Your session has expired. Please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid login session.")

    user = get_database().users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=401, detail="This account no longer exists.")
    return user


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    _jwt_settings()  # Validate configuration before creating a database record.
    db = get_database()
    now = datetime.now(timezone.utc)
    user = {
        "name": payload.name,
        "email": payload.email,
        "password_hash": password_hasher.hash(payload.password),
        "created_at": now,
        "updated_at": now,
        "is_active": True,
    }
    try:
        result = db.users.insert_one(user)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user["_id"] = result.inserted_id
    return {
        "access_token": _create_access_token(str(result.inserted_id)),
        "token_type": "bearer",
        "user": _public_user(user),
    }


@router.post("/login")
def login(payload: LoginRequest):
    _jwt_settings()
    user = get_database().users.find_one({"email": payload.email})
    if not user or not user.get("is_active", True) or not password_hasher.verify(
        payload.password, user.get("password_hash", "")
    ):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    return {
        "access_token": _create_access_token(str(user["_id"])),
        "token_type": "bearer",
        "user": _public_user(user),
    }


@router.get("/me")
def read_profile(current_user: dict[str, Any] = Depends(get_current_user)):
    return {"user": _public_user(current_user)}


@router.patch("/me")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    get_database().users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"name": payload.name, "updated_at": now}},
    )
    current_user["name"] = payload.name
    current_user["updated_at"] = now
    return {"user": _public_user(current_user)}
