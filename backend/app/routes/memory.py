"""Long-term memory and Session 1 vs Session 5 comparison routes."""

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from pymongo.database import Database

from app.database import get_database
from app.models import UserMemoryOut
from app.services.memory_service import get_or_create_memory, now_iso

router = APIRouter(prefix="/api/memory", tags=["Memory"])


class PreferenceUpdateIn(BaseModel):
    user_id: str = "demo_user"
    key: str
    value: str


class MemoryItemIn(BaseModel):
    user_id: str = "demo_user"
    key: str = ""
    value: str = ""


@router.get("", response_model=UserMemoryOut)
def get_memory(
    user_id: str = Query(default="demo_user"),
    db: Database = Depends(get_database),
) -> UserMemoryOut:
    """Retrieve the user's long-term memory, preferences, and learned rules."""
    return UserMemoryOut(**get_or_create_memory(db, user_id))


@router.delete("")
def reset_memory(
    user_id: str = Query(default="demo_user"),
    db: Database = Depends(get_database),
) -> dict[str, str]:
    """Reset a user's sessions and memory (useful for re-running the Session 1 -> 5 demo)."""
    db["memories"].delete_many({"user_id": user_id})
    db["sessions"].delete_many({"user_id": user_id})
    return {"status": "reset", "user_id": user_id}


@router.patch("/preference")
def update_preference(
    payload: PreferenceUpdateIn,
    db: Database = Depends(get_database),
) -> UserMemoryOut:
    """Update or add a known preference."""
    memory = get_or_create_memory(db, payload.user_id)
    prefs = dict(memory.get("known_preferences", {}))
    prefs[payload.key] = payload.value
    db["memories"].update_one(
        {"user_id": payload.user_id},
        {"$set": {"known_preferences": prefs, "updated_at": now_iso()}},
        upsert=True,
    )
    return UserMemoryOut(**get_or_create_memory(db, payload.user_id))


@router.delete("/preference")
def delete_preference(
    user_id: str = Query(default="demo_user"),
    key: str = Query(...),
    db: Database = Depends(get_database),
) -> UserMemoryOut:
    """Delete a known preference."""
    memory = get_or_create_memory(db, user_id)
    prefs = dict(memory.get("known_preferences", {}))
    prefs.pop(key, None)
    db["memories"].update_one(
        {"user_id": user_id},
        {"$set": {"known_preferences": prefs, "updated_at": now_iso()}},
        upsert=True,
    )
    return UserMemoryOut(**get_or_create_memory(db, user_id))


@router.delete("/rule")
def delete_rule(
    user_id: str = Query(default="demo_user"),
    rule: str = Query(...),
    db: Database = Depends(get_database),
) -> UserMemoryOut:
    """Delete a learned rule."""
    memory = get_or_create_memory(db, user_id)
    rules = [r for r in memory.get("learned_rules", []) if r != rule]
    db["memories"].update_one(
        {"user_id": user_id},
        {"$set": {"learned_rules": rules, "updated_at": now_iso()}},
        upsert=True,
    )
    return UserMemoryOut(**get_or_create_memory(db, user_id))


@router.get("/comparison")
def get_session_comparison(
    user_id: str = Query(default="demo_user"),
    db: Database = Depends(get_database),
) -> dict:
    """Compare Session 1 with Session 5 (or latest session) and explain why behavior changed."""
    memory = get_or_create_memory(db, user_id)
    sessions = sorted(
        list(db["sessions"].find({"user_id": user_id}, {"_id": 0})),
        key=lambda s: s.get("session_number", 0),
    )

    session_1 = next((s for s in sessions if s.get("session_number") == 1), None)
    session_5 = next((s for s in sessions if s.get("session_number") >= 5), None)
    latest_session = sessions[-1] if sessions else None

    target_later = session_5 or (latest_session if latest_session and latest_session.get("session_number", 0) > 1 else None)

    return {
        "user_id": user_id,
        "total_sessions": len(sessions),
        "session_1": session_1,
        "session_5_or_latest": target_later,
        "learned_rules": memory.get("learned_rules", []),
        "known_preferences": memory.get("known_preferences", {}),
        "feedback_history": memory.get("feedback_history", []),
        "why_it_changed": (
            target_later.get("adaptation_explanation", "")
            if target_later
            else "Complete multiple sessions with feedback to observe how Session 5 adapts compared to Session 1."
        ),
    }
