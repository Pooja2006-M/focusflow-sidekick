"""Gemini-powered Sidekick AI Agent implementing Ask-Before-Assuming, Step-by-Step Guidance, Feedback Learning, and Long-Term Memory."""

import json
from typing import Any
from fastapi import HTTPException
from google import genai
from google.genai import types

from app.config import settings


def _get_client() -> genai.Client:
    key = settings.GEMINI_API_KEY
    if not key or key == "your_gemini_api_key_here":
        raise HTTPException(
            status_code=400,
            detail=(
                "GEMINI_API_KEY is not configured. Add your Gemini API key to "
                "backend/.env (GEMINI_API_KEY=...) and restart the backend server."
            ),
        )
    return genai.Client(api_key=key)


def _parse_json(raw_text: str) -> dict[str, Any]:
    text = (raw_text or "").strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini returned invalid JSON. Please try again. ({exc})",
        ) from exc


def _call_gemini_json(prompt: str) -> dict[str, Any]:
    client = _get_client()
    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.3,
            ),
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemini API error: {exc}") from exc
    return _parse_json(response.text or "{}")


def decide_clarification_or_plan(
    goal: str,
    session_number: int,
    memory: dict[str, Any],
) -> dict[str, Any]:
    """
    Requirement 1 (Ask Before Assuming) + Requirement 4 (Long-Term Memory):
    Check if the user's goal needs clarifying questions, while reusing known preferences
    so we don't re-ask what we already learned in earlier sessions.
    """
    known_prefs = memory.get("known_preferences", {})
    learned_rules = memory.get("learned_rules", [])

    prompt = f"""
You are FocusFlow Sidekick, an adaptive AI assistant.
This is Session #{session_number} for this user.

User Goal: "{goal}"
Known User Preferences from Long-Term Memory: {json.dumps(known_prefs)}
Learned Rules from Past Feedback: {json.dumps(learned_rules)}

Task:
Decide whether you need to ask 2-3 short follow-up questions BEFORE building an action plan, OR if you already have enough context (from the goal + known preferences) to build the plan directly.

Rules:
- NEVER assume skill level, daily available time, or learning preference if they are not in the goal or Known User Preferences.
- If Known User Preferences already tell you their level/time/style, do NOT ask those again! You may either ask 0 questions (needs_clarification: false) or only ask 1-2 goal-specific questions if truly unclear.
- In Session 1 with empty preferences and a broad goal, ALWAYS set needs_clarification: true and ask 2-3 helpful questions.

Return ONLY valid JSON:
{{
  "needs_clarification": true,
  "clarifying_questions": ["Question 1?", "Question 2?"],
  "memory_used": ["Short bullet of any memory/rule used, or empty list"]
}}
"""
    data = _call_gemini_json(prompt)
    needs = bool(data.get("needs_clarification", False))
    questions = [str(q).strip() for q in data.get("clarifying_questions", []) if str(q).strip()]
    memory_used = [str(m).strip() for m in data.get("memory_used", []) if str(m).strip()]

    if needs and not questions:
        questions = [
            "What is your current experience level with this topic?",
            "How much time can you spend per session (e.g., 15 mins, 30 mins, 1 hour)?",
        ]

    return {
        "needs_clarification": needs,
        "clarifying_questions": questions[:3],
        "memory_used": memory_used,
    }


def generate_adaptive_plan(
    goal: str,
    session_number: int,
    clarification_answers: dict[str, str],
    memory: dict[str, Any],
) -> dict[str, Any]:
    """
    Requirement 2 (Guide Step by Step) + Requirement 3 (Learn from Feedback) + Requirement 4 (Memory):
    Generate a personalized step-by-step action plan that adapts to past feedback.
    """
    known_prefs = memory.get("known_preferences", {})
    learned_rules = memory.get("learned_rules", [])
    feedback_history = memory.get("feedback_history", [])[-5:]

    prompt = f"""
You are FocusFlow Sidekick, an adaptive AI assistant guiding a user step by step.
Session Number: {session_number}
User Goal: "{goal}"
Clarification Answers for this session: {json.dumps(clarification_answers)}
Known Long-Term Preferences: {json.dumps(known_prefs)}
Learned Rules from Past Feedback (MUST FOLLOW STRICTLY): {json.dumps(learned_rules)}
Recent Feedback History: {json.dumps(feedback_history)}

Instructions:
1. Break the goal into 4 to 5 clear, sequential steps.
2. Strictly apply ALL Learned Rules from Past Feedback:
   - If a rule says keep steps short / under 15 minutes, set estimated_minutes <= 15 and keep instructions concise.
   - If a rule says hands-on / more examples / less theory, make every step practical with a concrete example or mini-task in `example_or_tip`.
3. Write `adaptation_explanation` (1-2 sentences) explaining how this plan used their Long-Term Memory and past feedback (or note that this is Session 1 with no prior feedback yet).

Return ONLY valid JSON:
{{
  "memory_used": ["Preference or rule applied 1", "Preference or rule applied 2"],
  "adaptation_explanation": "Clear explanation of why the plan is structured this way.",
  "plan_steps": [
    {{
      "step_number": 1,
      "title": "Short action title",
      "instruction": "Clear, beginner-friendly step instruction.",
      "estimated_minutes": 15,
      "example_or_tip": "Concrete example or practical tip."
    }}
  ]
}}
"""
    data = _call_gemini_json(prompt)
    raw_steps = data.get("plan_steps", [])
    steps = []
    for idx, item in enumerate(raw_steps[:6], start=1):
        if isinstance(item, dict):
            try:
                mins = int(item.get("estimated_minutes", 15))
            except (TypeError, ValueError):
                mins = 15
            steps.append(
                {
                    "step_number": int(item.get("step_number", idx)),
                    "title": str(item.get("title", f"Step {idx}")).strip(),
                    "instruction": str(item.get("instruction", "")).strip(),
                    "estimated_minutes": max(5, min(120, mins)),
                    "example_or_tip": str(item.get("example_or_tip", "")).strip(),
                    "completed": False,
                }
            )

    return {
        "memory_used": [str(m).strip() for m in data.get("memory_used", []) if str(m).strip()],
        "adaptation_explanation": str(data.get("adaptation_explanation", "")).strip(),
        "plan_steps": steps,
    }


def answer_step_question(
    goal: str,
    step: dict[str, Any],
    question: str,
    memory: dict[str, Any],
) -> str:
    """Answer a user's question about the current step using Long-Term Memory & Learned Rules."""
    learned_rules = memory.get("learned_rules", [])
    known_prefs = memory.get("known_preferences", {})

    prompt = f"""
You are FocusFlow Sidekick helping a user who is currently on Step {step.get('step_number')}: "{step.get('title')}".
Goal: "{goal}"
Step Instruction: "{step.get('instruction')}"
User Question: "{question}"
Known Preferences: {json.dumps(known_prefs)}
Learned Rules from Past Feedback (follow strictly): {json.dumps(learned_rules)}

Give a concise, encouraging, practical answer tailored to their learned preferences.
Return ONLY valid JSON:
{{
  "answer": "Your helpful, tailored response."
}}
"""
    data = _call_gemini_json(prompt)
    return str(data.get("answer", "")).strip()


def chat_with_sidekick(
    message: str,
    recent_history: list[dict[str, Any]],
    memory: dict[str, Any],
) -> dict[str, Any]:
    """Conversational Sidekick AI Chatbot that asks before assuming and uses Long-Term Memory."""
    known_prefs = memory.get("known_preferences", {})
    learned_rules = memory.get("learned_rules", [])
    session_count = memory.get("session_count", 0)

    history_text = "\n".join(
        f"{m.get('role', 'user').upper()}: {m.get('content', '')}"
        for m in recent_history[-8:]
    )

    prompt = f"""
You are FocusFlow Sidekick, a smart, adaptive AI Chatbot (not a generic stateless bot).
Session Count: {session_count}
Known User Preferences (Long-Term Memory): {json.dumps(known_prefs)}
Learned Rules from Past Feedback (MUST FOLLOW): {json.dumps(learned_rules)}

Recent Conversation:
{history_text or "(New conversation)"}

Latest User Message: "{message}"

Behavior Rules:
1. Ask Before Assuming: If the user's request is vague and preferences aren't known yet, ask 1-2 short clarifying questions first.
2. Guide Step by Step: When giving advice or a plan, structure it into clear numbered steps.
3. Follow Learned Rules strictly (e.g., short steps, hands-on examples if requested).
4. If a learned rule says "too long" / keep short, keep the reply concise and use fewer than 5 bullets/steps.

Return ONLY valid JSON:
{{
  "reply": "Your clear, helpful, well-formatted Sidekick response.",
  "memory_applied": ["Short note of any preference or feedback rule used (empty list if none)"]
}}
"""
    data = _call_gemini_json(prompt)
    return {
        "reply": str(data.get("reply", "")).strip(),
        "memory_applied": [str(m).strip() for m in data.get("memory_applied", []) if str(m).strip()],
    }
