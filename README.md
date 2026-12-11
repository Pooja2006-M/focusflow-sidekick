# FocusFlow Sidekick — Track 2: Sidekick AI Agent Hackathon

**FocusFlow Sidekick** is a beginner-friendly, full-stack adaptive AI assistant built for **Track 2 – Sidekick** of the Vlinder AI Agent Hackathon.

Unlike a stateless chatbot, FocusFlow Sidekick:
1. **Asks Before Assuming**: Checks Long-Term Memory first and asks 2–3 clarifying questions if key details (experience level, available time, learning style) are missing.
2. **Guides Step by Step**: Breaks goals into numbered, actionable steps with time estimates and examples, guiding the user one step at a time.
3. **Learns from Feedback**: Collects step/session feedback (`worked`, `too_long`, `too_theoretical`, `needs_examples`, `too_hard`) and converts it into reusable rules.
4. **Long-Term Memory (MongoDB)**: Stores user preferences, past goals, feedback history, and learned rules across sessions.
5. **Session 1 vs Session 5 Adaptation**: Includes a dedicated comparison view proving how Session 5 behaves differently from Session 1 and explaining why.

## Folder Structure

```text
Vlinder/
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point & CORS
│   │   ├── config.py                # Loads GEMINI_API_KEY & MONGODB_URI
│   │   ├── database.py              # MongoDB connection helper
│   │   ├── models.py                # Pydantic schemas
│   │   ├── services/
│   │   │   ├── memory_service.py    # Long-term memory & feedback rule learning
│   │   │   └── sidekick_agent.py    # Gemini adaptive Sidekick agent
│   │   └── routes/
│   │       ├── sessions.py          # Start session, answer clarifications, complete steps
│   │       ├── feedback.py          # Record feedback & update learned rules
│   │       └── memory.py            # Memory inspection, reset & Session 1 vs 5 comparison
│   └── tests/
│       └── test_sidekick.py         # Automated tests for all Track 2 requirements
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/client.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── MemorySidebar.jsx
        │   └── StepGuideCard.jsx
        └── pages/
            ├── SidekickWorkspace.jsx
            ├── MemoryInsightsPage.jsx
            └── SessionComparisonPage.jsx
```

## Step-by-Step Setup & Execution

### 1. Backend Setup (FastAPI + MongoDB + Gemini)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```
Edit `backend/.env` with your **Gemini API Key** and **MongoDB URI** (local `mongodb://localhost:27017` or a free MongoDB Atlas `mongodb+srv://...` connection string):
```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=focusflow_sidekick
```
Start the backend:
```powershell
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup (React + Vite)
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Run Automated Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -p no:anyio -v tests/test_sidekick.py
```

## How to Demo Session 1 vs Session 5
1. **Session 1**: Enter a broad goal (e.g., *"Learn React"*). The Sidekick asks clarifying questions first, then builds a standard plan.
2. **Feedback (Sessions 1–4)**: Click **Too Long (<15m)** and **Too Theoretical** on a step. These rules are saved to MongoDB.
3. **Session 5**: Enter a new goal (e.g., *"Learn React Hooks"*). The Sidekick skips redundant questions it already remembers from Long-Term Memory, keeps every step under 15 minutes with hands-on examples, and explains *why* in the **Session 1 vs Session 5** tab.
