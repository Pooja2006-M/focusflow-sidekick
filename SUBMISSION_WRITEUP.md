# FocusFlow Sidekick - Submission Write-up (Track 2: Sidekick)

## 1) Problem
Most AI assistants respond like stateless chatbots: they assume missing context, give generic one-shot answers, and forget user preferences after the session. For learners and builders, this creates friction because users repeat themselves, plans do not match their level or time, and feedback does not improve future help.

**Problem statement:** Build a Sidekick AI agent that helps users complete real goals by asking before assuming, guiding step-by-step, learning from feedback, and behaving differently in later sessions because of long-term memory.

## 2) Solution
**FocusFlow Sidekick** is a full-stack adaptive assistant for goal planning and learning support.

It supports:
- **Ask before assuming:** detects missing context and asks clarifying questions before generating a plan.
- **Step-by-step guidance:** breaks goals into actionable steps with time estimates and practical tips/examples.
- **Learn from feedback:** captures Helpful/Needs change feedback and reason tags (too long, too theoretical, needs examples, too hard, etc.) and converts them into reusable rules.
- **Long-term memory:** stores preferences, past goals, learned rules, and feedback history in MongoDB across sessions.
- **Visible adaptation (Session 1 vs Session 5):** compares baseline vs adapted behavior (questions asked, step timing/style, rules applied) and explains why it changed.

## 3) Architecture

### Frontend (React + Vite)
- `frontend/src/App.jsx`: app shell, auth gate, theme (dark/light) and accent settings.
- `frontend/src/api/client.js`: API wrapper for auth/chat/sessions/feedback/memory.
- Key pages:
  - `DashboardPage.jsx`: session overview, current goal, next step, stage stepper, learned memory, recent feedback, session history, demo script.
  - `ChatbotPage.jsx`: AI Sidekick chat, clarifying quick-reply chips, Helpful/Needs change feedback, "Adapted from your feedback" badge (click to view rule used).
  - `SidekickWorkspace.jsx` (Goals): create goal/session, clarification flow, step-by-step plan execution, per-step help/feedback.
  - `MemoryInsightsPage.jsx`: view/edit/delete preferences and rules, reset memory (with confirmation).
  - `FeedbackHistoryPage.jsx`: filterable feedback log.
  - `SessionComparisonPage.jsx`: Session 1 vs Session 5 metrics and explanation.
  - `SettingsPage.jsx`: theme/accent and clear-data controls.

### Backend (FastAPI + MongoDB + Gemini)
- `backend/app/main.py`: FastAPI app, CORS, routers.
- `backend/app/routes/`
  - `auth.py`: register/login.
  - `sessions.py`: start session, submit clarifications, complete step, ask step help.
  - `feedback.py`: session feedback + general/chat feedback to memory.
  - `memory.py`: memory read/reset + preference/rule edit/delete + comparison endpoint.
  - `chat.py`: chat endpoint with memory-aware responses.
- `backend/app/services/`
  - `sidekick_agent.py`: Gemini prompt/JSON orchestration for clarification, planning, step-help, chat.
  - `memory_service.py`: MongoDB memory model, feedback-to-rule learning, session/goal tracking.
- `backend/app/database.py`: MongoDB connection.
- `backend/app/models.py`: Pydantic schemas.

### Data stored (MongoDB)
- `users`: account records (hashed password + salt).
- `sessions`: goal sessions, clarifying Q/A, plan steps, status, adaptation explanation.
- `memories`: known preferences, learned rules, past goals, feedback history, session count.
- `chat_messages`: chat history and memory-applied metadata.

## 4) How the Sidekick adapts
1. User starts a goal/session.
2. Agent checks long-term memory (preferences + learned rules).
3. If context is missing, it asks clarifying questions (tappable options in UI).
4. It generates a step-by-step plan using memory + feedback rules.
5. User gives feedback (Helpful/Needs change + tags/notes).
6. Feedback is converted into persistent rules (for example, "too long" -> shorter steps, fewer than 5 bullets).
7. Next sessions reuse memory/rules, ask fewer redundant questions, and produce adapted plans/replies.
8. Comparison view shows Session 1 vs Session 5 differences and why.

## 5) Safety and responsible handling
- **No blind assumptions:** clarification-first flow when user context is missing.
- **User control over memory:** users can view, edit, delete memory items/rules and reset data.
- **Transparency:** UI shows "Adapted from your feedback" and exposes which memory/rule was used.
- **Error handling:** API/UI error states and retry actions; backend returns clear HTTP errors.
- **Secrets/config:** API keys and DB URI are loaded from `backend/.env` (not hardcoded in source).
- **Basic auth safety (demo level):** passwords are salted + hashed (SHA-256) before storage.
- **Scoped data access by user_id:** requests and memory records are separated per user.

Note: This is a hackathon prototype. Production hardening would add proper auth tokens/sessions, stronger password hashing (bcrypt/argon2), rate limiting, audit logging, and stricter data governance.

## 6) Evidence it works
- **Automated tests:** `backend/tests/test_sidekick.py` covers clarification-first flow, step-by-step guidance, feedback learning, memory persistence, and Session 1 vs Session 5 adaptation behavior (in-memory DB, mocked agent logic).
- **Live UI evidence:**
  - Dashboard shows session number, learned preferences/rules, recent feedback, and session history with "what changed since last time".
  - Session Comparison page shows metrics table (clarifying questions, negative feedback count, rules/memory used, step length/time).
  - Chat/plan UI shows "Adapted from your feedback" badge and rule-used details.
- **Real-task demo flow:** "Learn Python" (Session 1) -> give feedback (too long/too theoretical) -> later "Learn React Hooks" (Session 5) produces adapted behavior.

## 7) How to run
### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# set GEMINI_API_KEY and MONGODB_URI in backend/.env
uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
