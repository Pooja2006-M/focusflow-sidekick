"""Feedback routes: collect user feedback and learn reusable rules."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from pymongo.database import Database

from app.database import get_database
from app.models import FeedbackIn, UserMemoryOut
from app.services.memory_service import get_or_create_memory, now_iso, record_feedback_and_learn

router = APIRouter(prefix="/api/feedback", tags=["Feedback"])


class GeneralFeedbackIn(BaseModel):
    user_id: str = "demo_user"
    rating: str  # "worked" or a negative tag like "too_long"
    comment: str = ""
    context: str = ""  # e.g. chat reply snippet


@router.post("", response_model=UserMemoryOut)
def submit_feedback(
    payload: FeedbackIn,
    db: Database = Depends(get_database),
) -> UserMemoryOut:
    """Record user feedback for a session/step and update Long-Term Memory rules."""
    session = db["sessions"].find_one(
        {"session_id": payload.session_id, "user_id": payload.user_id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    updated_memory = record_feedback_and_learn(
        db=db,
        user_id=payload.user_id,
        session_id=payload.session_id,
        session_number=int(session.get("session_number", 1)),
        rating=payload.rating,
        comment=payload.comment,
        step_number=payload.step_number,
    )
    return UserMemoryOut(**updated_memory)


@router.post("/general", response_model=UserMemoryOut)
def submit_general_feedback(
    payload: GeneralFeedbackIn,
    db: Database = Depends(get_database),
) -> UserMemoryOut:
    """Record general/chat feedback into long-term memory (no session required)."""
    memory = get_or_create_memory(db, payload.user_id)
    rating = payload.rating.strip() or "worked"
    rule_map = {
        "worked": "The previous response style worked well; keep this approach.",
        "too_long": "Keep answers short: use fewer than 5 bullets and keep each step under 15 minutes.",
        "wrong": "Double-check accuracy before answering; ask a clarifying question when unsure.",
        "not my level": "Match explanations to the user's level and adjust difficulty.",
        "too_basic": "Provide more depth and advanced detail when appropriate.",
    }
    learned_rule = rule_map.get(rating, f"Adapt based on feedback: {rating}.")
    comment = payload.comment.strip()
    if payload.context.strip():
        ctx = payload.context.strip()[:120]
        comment = (f"[{ctx}] {comment}").strip()
    if comment:
        learned_rule = f"{learned_rule} (Note: {comment[:140]})"

    learned_rules = list(memory.get("learned_rules", []))
    if learned_rule not in learned_rules:
        learned_rules.append(learned_rule)

    history = list(memory.get("feedback_history", []))
    history.append(
        {
            "session_id": "chat",
            "session_number": int(memory.get("session_count", 0) or 0),
            "step_number": None,
            "rating": rating,
            "comment": comment,
            "learned_rule": learned_rule,
            "created_at": now_iso(),
        }
    )
    db["memories"].update_one(
        {"user_id": payload.user_id},
        {"$set": {"learned_rules": learned_rules, "feedback_history": history, "updated_at": now_iso()}},
        upsert=True,
    )
    return UserMemoryOut(**get_or_create_memory(db, payload.user_id))
