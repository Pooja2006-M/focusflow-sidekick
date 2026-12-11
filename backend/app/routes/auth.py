"""Simple beginner-friendly authentication routes backed by MongoDB."""

import hashlib
import secrets
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.database import get_database
from app.models import AuthUserOut, LoginIn, RegisterIn
from app.services.memory_service import now_iso

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _hash_password(password: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def _make_user_id(email: str) -> str:
    return email.strip().lower()


@router.post("/register", response_model=AuthUserOut)
def register_user(
    payload: RegisterIn,
    db: Database = Depends(get_database),
) -> AuthUserOut:
    """Register a new user account in MongoDB."""
    email = payload.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    existing = db["users"].find_one({"email": email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    salt = secrets.token_hex(8)
    user_doc = {
        "user_id": _make_user_id(email),
        "name": payload.name.strip(),
        "email": email,
        "salt": salt,
        "password_hash": _hash_password(payload.password, salt),
        "created_at": now_iso(),
    }
    db["users"].update_one({"email": email}, {"$set": user_doc}, upsert=True)

    return AuthUserOut(
        user_id=user_doc["user_id"],
        name=user_doc["name"],
        email=user_doc["email"],
    )


@router.post("/login", response_model=AuthUserOut)
def login_user(
    payload: LoginIn,
    db: Database = Depends(get_database),
) -> AuthUserOut:
    """Authenticate an existing user against MongoDB."""
    email = payload.email.strip().lower()
    user = db["users"].find_one({"email": email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    expected_hash = _hash_password(payload.password, user.get("salt", ""))
    if expected_hash != user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    return AuthUserOut(
        user_id=user["user_id"],
        name=user["name"],
        email=user["email"],
    )
