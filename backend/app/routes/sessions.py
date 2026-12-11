"""Session routes: Ask Before Assuming, Step-by-Step Guidance, and Progress."""

import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database

from app.database import get_database
from app.models import (
    ClarificationAnswerIn,
    SessionOut,
    SessionStartIn,
    StepCompleteIn,
    StepHelpIn,
    StepHelpOut,
)
from app.services.memory_service import (
    get_or_create_memory,
    increment_session_and_goal,
    now_iso,
    update_preferences_from_answers,
)
from app.services.sidekick_agent import (
    answer_step_question,
    decide_clarification_or_plan,
    generate_adaptive_plan,
)

router = APIRouter(prefix="/api/sessions", tags=["Sessions"])


@router.get("", response_model=list[SessionOut])
def list_sessions(
    user_id: str = Query(default="demo_user"),
    db: Database = Depends(get_database),
) -> list[SessionOut]:
    """List all sessions for a user ordered by session_number."""
    cursor = db["sessions"].find({"user_id": user_id}, {"_id": 0})
    docs = sorted(list(cursor), key=lambda d: d.get("session_number", 0))
    return [SessionOut(**d) for d in docs]


@router.post("/start", response_model=SessionOut)
def start_session(
    payload: SessionStartIn,
    db: Database = Depends(get_database),
) -> SessionOut:
    """Start a new Sidekick session: checks Long-Term Memory and asks clarifying questions if needed."""
    goal = payload.goal.strip()
    session_number, memory = increment_session_and_goal(db, payload.user_id, goal)
    session_id = str(uuid.uuid4())[:8]

    decision = decide_clarification_or_plan(goal, session_number, memory)
    if decision["needs_clarification"]:
        doc = {
            "session_id": session_id,
            "session_number": session_number,
            "user_id": payload.user_id,
            "goal": goal,
            "status": "needs_clarification",
            "clarifying_questions": decision["clarifying_questions"],
            "clarification_answers": {},
            "plan_steps": [],
            "current_step_index": 0,
            "memory_used": decision["memory_used"],
            "adaptation_explanation": "Asking clarifying questions before making assumptions.",
            "created_at": now_iso(),
        }
    else:
        plan = generate_adaptive_plan(goal, session_number, {}, memory)
        doc = {
            "session_id": session_id,
            "session_number": session_number,
            "user_id": payload.user_id,
            "goal": goal,
            "status": "plan_ready",
            "clarifying_questions": [],
            "clarification_answers": {},
            "plan_steps": plan["plan_steps"],
            "current_step_index": 0,
            "memory_used": plan["memory_used"] or decision["memory_used"],
            "adaptation_explanation": plan["adaptation_explanation"],
            "created_at": now_iso(),
        }

    db["sessions"].update_one({"session_id": session_id}, {"$set": doc}, upsert=True)
    return SessionOut(**doc)


@router.post("/clarify", response_model=SessionOut)
def submit_clarifications(
    payload: ClarificationAnswerIn,
    db: Database = Depends(get_database),
) -> SessionOut:
    """Save clarification answers to Long-Term Memory and generate the step-by-step plan."""
    session = db["sessions"].find_one(
        {"session_id": payload.session_id, "user_id": payload.user_id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    memory = update_preferences_from_answers(db, payload.user_id, payload.answers)
    plan = generate_adaptive_plan(
        session["goal"],
        session["session_number"],
        payload.answers,
        memory,
    )

    session["status"] = "plan_ready"
    session["clarification_answers"] = payload.answers
    session["plan_steps"] = plan["plan_steps"]
    session["current_step_index"] = 0
    session["memory_used"] = plan["memory_used"]
    session["adaptation_explanation"] = plan["adaptation_explanation"]

    db["sessions"].update_one({"session_id": payload.session_id}, {"$set": session})
    return SessionOut(**session)


@router.post("/ask-step", response_model=StepHelpOut)
def ask_step_help(
    payload: StepHelpIn,
    db: Database = Depends(get_database),
) -> StepHelpOut:
    """Ask the Sidekick for help on a specific step, personalized with Long-Term Memory."""
    session = db["sessions"].find_one(
        {"session_id": payload.session_id, "user_id": payload.user_id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    step = next(
        (s for s in session.get("plan_steps", []) if int(s.get("step_number", 0)) == payload.step_number),
        None,
    )
    if not step:
        raise HTTPException(status_code=404, detail=f"Step {payload.step_number} not found.")

    memory = get_or_create_memory(db, payload.user_id)
    answer = answer_step_question(session["goal"], step, payload.question.strip(), memory)
    return StepHelpOut(step_number=payload.step_number, answer=answer)


@router.post("/complete-step", response_model=SessionOut)
def complete_step(
    payload: StepCompleteIn,
    db: Database = Depends(get_database),
) -> SessionOut:
    """Mark the current step complete and advance the user to the next step."""
    session = db["sessions"].find_one(
        {"session_id": payload.session_id, "user_id": payload.user_id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    steps = session.get("plan_steps", [])
    found = False
    for step in steps:
        if int(step.get("step_number", 0)) == payload.step_number:
            step["completed"] = True
            found = True
            break

    if not found:
        raise HTTPException(status_code=404, detail=f"Step {payload.step_number} not found.")

    all_done = all(s.get("completed") for s in steps)
    next_index = next(
        (i for i, s in enumerate(steps) if not s.get("completed")),
        max(0, len(steps) - 1),
    )

    session["plan_steps"] = steps
    session["current_step_index"] = next_index
    session["status"] = "completed" if all_done else "plan_ready"

    db["sessions"].update_one({"session_id": payload.session_id}, {"": session})
    return SessionOut(**session)
