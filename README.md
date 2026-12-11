# FocusFlow Sidekick (Track 2: Sidekick AI Agent)

FocusFlow Sidekick is a full-stack AI assistant that helps users complete goals by asking clarifying questions, guiding them step by step, learning from feedback, and adapting across sessions using long-term memory.

## Features
- Ask before assuming: asks clarifying questions when context is missing.
- Step-by-step guidance: generates an actionable plan with time estimates and tips.
- Feedback learning: saves feedback as reusable rules.
- Long-term memory: stores preferences, goals, rules, and feedback in MongoDB.
- Session 1 vs Session 5 comparison: shows how behavior changed over time.

## Tech Stack
- Frontend: React + Vite
- Backend: FastAPI (Python)
- Database: MongoDB
- AI model: Google Gemini (configured via `.env`)

## Project Structure
```text
Vlinder/
  backend/
    app/
      routes/        # auth, chat, sessions, feedback, memory APIs
      services/      # memory + sidekick agent logic
      main.py
    tests/
    .env.example
    requirements.txt
  frontend/
    src/
      pages/         # Dashboard, Chatbot, Goals, Memory, Feedback, Comparison, Settings
      components/
      api/client.js
    package.json
  DEMO_VIDEO_SCRIPT.md
  SUBMISSION_WRITEUP.md
```

## Setup and Run (Windows)

### 1. Start MongoDB
Make sure MongoDB is running locally, or use a MongoDB Atlas URI in `backend/.env`.

### 2. Backend setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Open `backend/.env` and set your values:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=focusflow_sidekick
```

Run the backend:
```powershell
uvicorn app.main:app --reload --port 8000
```

Backend health check: `http://127.0.0.1:8000/api/health`

### 3. Frontend setup (new terminal)
```powershell
cd frontend
npm install
npm run dev
```

Open the app: `http://localhost:5173`

## Run Tests
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest -p no:anyio -v tests/test_sidekick.py
```

## Demo Flow (Session 1 to Session 5)
1. Start a new goal (example: `Learn Python`).
2. Answer the clarifying questions.
3. Give feedback on steps (for example: `Too Long`, `Too Theoretical`).
4. Create more sessions and give feedback.
5. Start Session 5 (example: `Learn React Hooks`) and compare the adapted plan in the Session Comparison page.

## Notes
- Do not commit `backend/.env` (it contains secrets).
- If the Gemini model in `.env` is unavailable, replace `GEMINI_MODEL` with a model available in your Google AI Studio account and restart the backend.
