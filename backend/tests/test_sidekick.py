"""Automated tests for FocusFlow Sidekick (Track 2 mandatory requirements + Session 1 vs 5)."""

from typing import Any

from app.main import health_check
from app.models import (
    ChatMessageIn,
    ClarificationAnswerIn,
    FeedbackIn,
    LoginIn,
    RegisterIn,
    SessionStartIn,
    StepCompleteIn,
    StepHelpIn,
)
from app.routes.auth import login_user, register_user
from app.routes.chat import get_chat_history, send_chat_message
from app.routes.feedback import submit_feedback
from app.routes.memory import get_memory, get_session_comparison, reset_memory
from app.routes.sessions import ask_step_help, complete_step, start_session, submit_clarifications


class InMemoryCollection:
    """Minimal in-memory MongoDB collection double for fast unit tests."""

    def __init__(self) -> None:
        self.docs: list[dict[str, Any]] = []

    def _matches(self, doc: dict[str, Any], query: dict[str, Any]) -> bool:
        return all(doc.get(k) == v for k, v in query.items())

    def find_one(self, query: dict[str, Any], projection: dict[str, int] | None = None):
        for doc in self.docs:
            if self._matches(doc, query):
                return dict(doc)
        return None

    def find(self, query: dict[str, Any], projection: dict[str, int] | None = None):
        return [dict(doc) for doc in self.docs if self._matches(doc, query)]

    def update_one(self, query: dict[str, Any], update: dict[str, Any], upsert: bool = False):
        for idx, doc in enumerate(self.docs):
            if self._matches(doc, query):
                updated = dict(doc)
                updated.update(update.get("$set", {}))
                self.docs[idx] = updated
                return
        if upsert:
            new_doc = dict(query)
            new_doc.update(update.get("$set", {}))
            self.docs.append(new_doc)

    def delete_many(self, query: dict[str, Any]):
        self.docs = [d for d in self.docs if not self._matches(d, query)]


class InMemoryDatabase:
    def __init__(self) -> None:
        self.collections: dict[str, InMemoryCollection] = {}

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self.collections:
            self.collections[name] = InMemoryCollection()
        return self.collections[name]


def test_health_check():
    res = health_check()
    assert res["status"] == "ok"


def test_register_and_login():
    db = InMemoryDatabase()
    created = register_user(
        RegisterIn(name="Pooja M", email="pooja@example.com", password="secret"),
        db=db,
    )
    assert created.user_id == "pooja@example.com"
    assert created.name == "Pooja M"

    logged_in = login_user(
        LoginIn(email="pooja@example.com", password="secret"),
        db=db,
    )
    assert logged_in.user_id == "pooja@example.com"


def test_ask_before_assuming_and_step_by_step_guidance(monkeypatch):
    db = InMemoryDatabase()

    # Session 1: broad goal -> Sidekick asks clarifying questions first
    monkeypatch.setattr(
        "app.routes.sessions.decide_clarification_or_plan",
        lambda goal, session_num, mem: {
            "needs_clarification": True,
            "clarifying_questions": [
                "What is your current experience level?",
                "How many minutes per day can you study?",
            ],
            "memory_used": [],
        },
    )

    s1 = start_session(SessionStartIn(user_id="u1", goal="Learn Python"), db=db)
    assert s1.status == "needs_clarification"
    assert len(s1.clarifying_questions) == 2

    # Answer clarifying questions -> Sidekick generates step-by-step plan & saves preferences
    monkeypatch.setattr(
        "app.routes.sessions.generate_adaptive_plan",
        lambda goal, session_num, answers, mem: {
            "memory_used": list(mem.get("known_preferences", {}).values()),
            "adaptation_explanation": "Session 1 baseline plan created from your answers.",
            "plan_steps": [
                {
                    "step_number": 1,
                    "title": "Variables & Types",
                    "instruction": "Practice variables in Python.",
                    "estimated_minutes": 30,
                    "example_or_tip": "x = 5",
                    "completed": False,
                },
                {
                    "step_number": 2,
                    "title": "Loops & Lists",
                    "instruction": "Write a simple for-loop.",
                    "estimated_minutes": 30,
                    "example_or_tip": "for i in range(3): print(i)",
                    "completed": False,
                },
            ],
        },
    )

    s1_plan = submit_clarifications(
        ClarificationAnswerIn(
            user_id="u1",
            session_id=s1.session_id,
            answers={
                "What is your current experience level?": "Beginner",
                "How many minutes per day can you study?": "30 mins",
            },
        ),
        db=db,
    )
    assert s1_plan.status == "plan_ready"
    assert len(s1_plan.plan_steps) == 2

    # Step-by-step help using Long-Term Memory
    monkeypatch.setattr(
        "app.routes.sessions.answer_step_question",
        lambda goal, step, q, mem: f"Hint for {step['title']}: use x = 5.",
    )
    help_res = ask_step_help(
        StepHelpIn(
            user_id="u1",
            session_id=s1.session_id,
            step_number=1,
            question="Give me a simple example",
        ),
        db=db,
    )
    assert "Variables & Types" in help_res.answer

    # Step-by-step completion
    after_step1 = complete_step(
        StepCompleteIn(user_id="u1", session_id=s1.session_id, step_number=1), db=db
    )
    assert after_step1.plan_steps[0].completed is True
    assert after_step1.current_step_index == 1
    assert after_step1.status == "plan_ready"

    after_step2 = complete_step(
        StepCompleteIn(user_id="u1", session_id=s1.session_id, step_number=2), db=db
    )
    assert after_step2.status == "completed"


def test_feedback_learning_long_term_memory_and_session_1_vs_5(monkeypatch):
    db = InMemoryDatabase()

    def fake_decide(goal, session_num, mem):
        # Session 1 asks questions; by Session 5 it already knows preferences from memory
        if session_num == 1:
            return {
                "needs_clarification": True,
                "clarifying_questions": ["Skill level?", "Preferred style?"],
                "memory_used": [],
            }
        return {
            "needs_clarification": False,
            "clarifying_questions": [],
            "memory_used": mem.get("learned_rules", []),
        }

    def fake_plan(goal, session_num, answers, mem):
        rules = mem.get("learned_rules", [])
        short_mode = any("15 minutes" in r for r in rules)
        hands_on = any("hands-on" in r for r in rules)
        mins = 12 if short_mode else 40
        tip = "Build a 10-line todo CLI" if hands_on else "Read documentation overview"
        explanation = (
            "Adapted for Session 5: kept steps under 15 mins and hands-on based on your feedback."
            if session_num >= 5
            else f"Session {session_num} plan."
        )
        return {
            "memory_used": rules,
            "adaptation_explanation": explanation,
            "plan_steps": [
                {
                    "step_number": 1,
                    "title": f"Step 1 for {goal}",
                    "instruction": "Focused micro-task" if short_mode else "Full module study",
                    "estimated_minutes": mins,
                    "example_or_tip": tip,
                    "completed": False,
                }
            ],
        }

    monkeypatch.setattr("app.routes.sessions.decide_clarification_or_plan", fake_decide)
    monkeypatch.setattr("app.routes.sessions.generate_adaptive_plan", fake_plan)

    # Session 1
    s1 = start_session(SessionStartIn(user_id="u5", goal="Learn React"), db=db)
    s1 = submit_clarifications(
        ClarificationAnswerIn(
            user_id="u5",
            session_id=s1.session_id,
            answers={"Skill level?": "Beginner", "Preferred style?": "Coding"},
        ),
        db=db,
    )
    assert s1.plan_steps[0].estimated_minutes == 40

    # User gives feedback across sessions 1-4
    submit_feedback(
        FeedbackIn(user_id="u5", session_id=s1.session_id, rating="too_long", comment="Keep under 15 mins"),
        db=db,
    )
    s2 = start_session(SessionStartIn(user_id="u5", goal="React Props"), db=db)
    submit_feedback(
        FeedbackIn(user_id="u5", session_id=s2.session_id, rating="too_theoretical", comment="More coding"),
        db=db,
    )
    start_session(SessionStartIn(user_id="u5", goal="React State"), db=db)
    start_session(SessionStartIn(user_id="u5", goal="React Effects"), db=db)

    # Session 5: behaves differently based on long-term memory & feedback!
    s5 = start_session(SessionStartIn(user_id="u5", goal="React Hooks"), db=db)
    assert s5.session_number == 5
    assert s5.status == "plan_ready"  # Skipped redundant questions!
    assert s5.plan_steps[0].estimated_minutes == 12  # Adapted from 40 mins -> 12 mins!
    assert "todo CLI" in s5.plan_steps[0].example_or_tip

    comp = get_session_comparison(user_id="u5", db=db)
    assert comp["session_1"]["plan_steps"][0]["estimated_minutes"] == 40
    assert comp["session_5_or_latest"]["plan_steps"][0]["estimated_minutes"] == 12
    assert len(comp["learned_rules"]) == 2
    assert "Session 5" in comp["why_it_changed"]

    mem = get_memory(user_id="u5", db=db)
    assert mem.session_count == 5

    reset_memory(user_id="u5", db=db)
    assert get_memory(user_id="u5", db=db).session_count == 0


def test_ai_chatbot_uses_long_term_memory(monkeypatch):
    db = InMemoryDatabase()
    monkeypatch.setattr(
        "app.routes.chat.chat_with_sidekick",
        lambda msg, history, mem: {
            "reply": f"Step 1 for '{msg}': Keep it under 15 mins.",
            "memory_applied": ["Keep steps under 15 mins"],
        },
    )
    reply = send_chat_message(
        ChatMessageIn(user_id="chat_u1", message="Help me learn React"),
        db=db,
    )
    assert "Step 1" in reply.content
    assert reply.memory_applied == ["Keep steps under 15 mins"]
    history = get_chat_history(user_id="chat_u1", db=db)
    assert len(history) == 2
