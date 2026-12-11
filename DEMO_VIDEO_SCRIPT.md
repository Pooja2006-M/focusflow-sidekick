# FocusFlow Sidekick — 3-Minute Demo Video Script (Track 2)

## Goal of the demo
Show a real Sidekick flow: asks before assuming -> guides step-by-step -> learns from feedback -> Session 5 behaves differently from Session 1 (with visible proof).

**Total time:** 2:45–3:00  
**Format:** screen recording + voiceover (no face cam needed)

---

## 0:00–0:20 — Intro (Problem + what we built)
**Show:** Dashboard (logged in)  
**Say (voiceover):**
“Hi, this is FocusFlow Sidekick for Track 2. Most chatbots are stateless and assume context. Our Sidekick asks before assuming, guides users step by step, learns from feedback, and remembers preferences across sessions.”

**Point to on screen:**
- Session number
- Current goal / next step
- “What I’ve learned about you” panel
- Session history / comparison nav

---

## 0:20–1:05 — Session 1 (Ask before assuming + step-by-step)
**Show:** Goals page (`Goal & Step Planner`)  
**Do:**
1. Type goal: `Learn Python`
2. Click **Start Session**
3. When clarifying questions appear, show tappable option chips
4. Select/type answers (example: `Beginner`, `30 min/day`, `Short & practical`)
5. Click **Create My Step-by-Step Plan**

**Say:**
“Session 1 starts with a broad goal. Instead of assuming, the Sidekick asks clarifying questions first. After answers, it creates a step-by-step plan with time estimates and practical tips.”

**Point to on screen:**
- Clarifying questions (before plan)
- Generated step cards
- Step timer/estimate + example/tip

---

## 1:05–1:45 — Feedback learning (real task + visible memory)
**Show:** Same session plan (current step)  
**Do:**
1. On a step, click **Too Long (<15m)** (and optionally **Too Theoretical**)
2. Add a short note: `Keep it short and hands-on`
3. Show success message / memory update
4. Go to **Memory** page

**Say:**
“When the user gives feedback, the Sidekick stores it as reusable rules in long-term memory, not just as chat text.”

**Point to on screen:**
- Feedback buttons
- Memory page: learned rules + feedback history
- (If using chat) 👍/👎 and “Adapted from your feedback” badge click showing `Rule used: ...`

---

## 1:45–2:30 — Session 5 (Adapted behavior / proof)
**Show:** Goals page again  
**Do:**
1. Create a few more sessions quickly (or show existing session history) to reach Session 5
   - Example goals: `React Props`, `React State`, `React Effects`, `Learn React Hooks`
2. Start Session 5 goal: `Learn React Hooks`
3. Show that it skips/reduces clarifying questions (uses remembered preferences) and gives adapted plan
4. Open **Session Comparison** page

**Say:**
“Now in a later session, the Sidekick behaves differently. It reuses memory, asks fewer redundant questions, and adapts the plan based on feedback — for example shorter, more hands-on steps.”

**Point to on screen:**
- Session 5 plan (shorter steps / hands-on tips)
- “Adapted from your feedback” / adaptation explanation
- Session 1 vs Session 5 metrics table:
  - clarifying questions count
  - 👎 count
  - rules applied/memory used
  - avg step length / step time

---

## 2:30–2:55 — Safety + memory control + close
**Show:** Memory page / Settings page  
**Do:**
1. Show edit/delete memory item
2. Show Reset memory confirmation (don’t need to fully reset if you want to keep demo state; just open modal)

**Say:**
“The user stays in control. Memory is transparent and editable, and data can be reset. API keys and DB config are kept in environment variables, and errors are handled with clear messages and retry actions.”

**Close line:**
“This is FocusFlow Sidekick — a memory-aware Sidekick that improves across sessions, not just a one-shot chatbot.”

---

## Recording checklist (before recording)
- Backend running (`uvicorn app.main:app --reload --port 8000`)
- Frontend running (`npm run dev`)
- MongoDB connected
- Gemini key set in `backend/.env`
- Use a clean demo account (or reset memory first)
- Browser zoom 100–110% for readability

## Backup plan (if live AI call fails)
- Show Dashboard + Memory + Session Comparison (already proves stored adaptation)
- Show test evidence: `cd backend && .\.venv\Scripts\python.exe -m pytest -p no:anyio -v tests/test_sidekick.py`
- Explain: “Model call failed, but stored memory/adaptation and automated tests still demonstrate the Sidekick behavior.”
