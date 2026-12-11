"""Pydantic schemas for FocusFlow Sidekick."""

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class RegisterIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=3, max_length=150)
    password: str = Field(..., min_length=4, max_length=100)


class LoginIn(BaseModel):
    email: str = Field(..., min_length=3, max_length=150)
    password: str = Field(..., min_length=4, max_length=100)


class AuthUserOut(BaseModel):
    user_id: str
    name: str
    email: str


class SessionStartIn(BaseModel):
    user_id: str = Field(default="demo_user", min_length=1)
    goal: str = Field(..., min_length=2, max_length=300)


class ClarificationAnswerIn(BaseModel):
    user_id: str = Field(default="demo_user", min_length=1)
    session_id: str = Field(..., min_length=1)
    answers: Dict[str, str] = Field(default_factory=dict)


class StepCompleteIn(BaseModel):
    user_id: str = Field(default="demo_user", min_length=1)
    session_id: str = Field(..., min_length=1)
    step_number: int = Field(..., ge=1)


class StepHelpIn(BaseModel):
    user_id: str = Field(default="demo_user", min_length=1)
    session_id: str = Field(..., min_length=1)
    step_number: int = Field(..., ge=1)
    question: str = Field(..., min_length=2, max_length=300)


class StepHelpOut(BaseModel):
    step_number: int
    answer: str


class ChatMessageIn(BaseModel):
    user_id: str = Field(default="demo_user", min_length=1)
    message: str = Field(..., min_length=1, max_length=2000)


class ChatMessageOut(BaseModel):
    role: Literal["user", "assistant"]
    content: str
    memory_applied: List[str] = Field(default_factory=list)
    created_at: str


class PlanStep(BaseModel):
    step_number: int
    title: str
    instruction: str
    estimated_minutes: int
    example_or_tip: str
    completed: bool = False


class SessionOut(BaseModel):
    session_id: str
    session_number: int
    user_id: str
    goal: str
    status: Literal["needs_clarification", "plan_ready", "completed"]
    clarifying_questions: List[str] = Field(default_factory=list)
    clarification_answers: Dict[str, str] = Field(default_factory=dict)
    plan_steps: List[PlanStep] = Field(default_factory=list)
    current_step_index: int = 0
    memory_used: List[str] = Field(default_factory=list)
    adaptation_explanation: str = ""
    created_at: str


class FeedbackIn(BaseModel):
    user_id: str = Field(default="demo_user", min_length=1)
    session_id: str = Field(..., min_length=1)
    step_number: Optional[int] = None
    rating: Literal[
        "worked",
        "too_long",
        "too_theoretical",
        "too_hard",
        "needs_examples",
    ]
    comment: str = ""


class FeedbackItem(BaseModel):
    session_id: str
    session_number: int
    step_number: Optional[int] = None
    rating: str
    comment: str
    learned_rule: str
    created_at: str


class UserMemoryOut(BaseModel):
    user_id: str
    session_count: int
    known_preferences: Dict[str, str] = Field(default_factory=dict)
    learned_rules: List[str] = Field(default_factory=list)
    past_goals: List[str] = Field(default_factory=list)
    feedback_history: List[FeedbackItem] = Field(default_factory=list)
    updated_at: Optional[str] = None
