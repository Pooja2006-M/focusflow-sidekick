"""Long-term memory and feedback learning service backed by MongoDB."""

from datetime import datetime, timezone
from typing import Any
from pymongo.database import Database


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


RATING_TO_RULE = {
    "worked": "Current step length and style worked well; maintain this format.",
    "too_long": "Keep every step short and focused (under 15 minutes per step). Use fewer than 5 bullets/steps when possible.",
    "too_theoretical": "Prioritize hands-on mini-exercises over long theory explanations.",
    "too_hard": "Break concepts into simpler beginner-friendly sub-steps with clear analogies.",
    "needs_examples": "Include a concrete, copy-ready code or real-world example in every step.",
}


def get_or_create_memory(db: Database, user_id: str) -> dict[str, Any]:
    """Retrieve a user's long-term memory from MongoDB, or initialize it."""
    doc = db["memories"].find_one({"user_id": user_id}, {"_id": 0})
    if not doc:
        doc = {
            "user_id": user_id,
            "session_count": 0,
            "known_preferences": {},
            "learned_rules": [],
            "past_goals": [],
            "feedback_history": [],
            "updated_at": now_iso(),
        }
        db["memories"].update_one({"user_id": user_id}, {"$set": doc}, upsert=True)
    return doc


def update_preferences_from_answers(
    db: Database,
    user_id: str,
    answers: dict[str, str],
) -> dict[str, Any]:
    """Persist user clarification answers into long-term memory for future sessions."""
    memory = get_or_create_memory(db, user_id)
    prefs = dict(memory.get("known_preferences", {}))
    for idx, (question, answer) in enumerate(answers.items(), start=1):
        clean_a = str(answer).strip()
        if clean_a:
            key = question.strip()[:80] or f"preference_{idx}"
            prefs[key] = clean_a

    db["memories"].update_one(
        {"user_id": user_id},
        {"$set": {"known_preferences": prefs, "updated_at": now_iso()}},
        upsert=True,
    )
    return get_or_create_memory(db, user_id)


def record_feedback_and_learn(
    db: Database,
    user_id: str,
    session_id: str,
    session_number: int,
    rating: str,
    comment: str,
    step_number: int | None = None,
) -> dict[str, Any]:
    """Store user feedback and extract a reusable rule for future sessions."""
    memory = get_or_create_memory(db, user_id)
    learned_rule = RATING_TO_RULE.get(rating, "Adapt to user feedback.")
    if comment.strip():
        learned_rule = f"{learned_rule} (User note: {comment.strip()})"

    learned_rules = list(memory.get("learned_rules", []))
    if learned_rule not in learned_rules:
        learned_rules.append(learned_rule)

    history = list(memory.get("feedback_history", []))
    history.append(
        {
            "session_id": session_id,
            "session_number": session_number,
            "step_number": step_number,
            "rating": rating,
            "comment": comment.strip(),
            "learned_rule": learned_rule,
            "created_at": now_iso(),
        }
    )

    db["memories"].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "learned_rules": learned_rules,
                "feedback_history": history,
                "updated_at": now_iso(),
            }
        },
        upsert=True,
    )
    return get_or_create_memory(db, user_id)


def increment_session_and_goal(db: Database, user_id: str, goal: str) -> tuple[int, dict[str, Any]]:
    """Increment session_count and record the goal in long-term memory."""
    memory = get_or_create_memory(db, user_id)
    new_count = int(memory.get("session_count", 0)) + 1
    past_goals = list(memory.get("past_goals", []))
    if goal not in past_goals:
        past_goals.append(goal)

    db["memories"].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "session_count": new_count,
                "past_goals": past_goals,
                "updated_at": now_iso(),
            }
        },
        upsert=True,
    )
    return new_count, get_or_create_memory(db, user_id)
