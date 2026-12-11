import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import MemorySidebar from "../components/MemorySidebar";
import StepGuideCard from "../components/StepGuideCard";

const SAMPLE_GOALS = [
  "Learn React Hooks",
  "Build a Python FastAPI API",
  "Prepare for DBMS Interview",
];

export default function SidekickWorkspace({ userId, userName }) {
  const [goal, setGoal] = useState("");
  const [sessionsList, setSessionsList] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [memory, setMemory] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshState = async () => {
    try {
      const [mem, sessions] = await Promise.all([api.getMemory(userId), api.listSessions(userId)]);
      setMemory(mem);
      setSessionsList(sessions);
      if (sessions.length > 0 && !currentSession) {
        setCurrentSession(sessions[sessions.length - 1]);
      }
    } catch (err) {
      setError(err.message || "Could not load Sidekick state.");
    }
  };

  useEffect(() => {
    refreshState();
  }, [userId]);

  const handleStartSession = async (e) => {
    e.preventDefault();
    if (!goal.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const session = await api.startSession(goal.trim(), userId);
      setCurrentSession(session);
      setAnswers({});
      setGoal("");
      const [mem, sessions] = await Promise.all([api.getMemory(userId), api.listSessions(userId)]);
      setMemory(mem);
      setSessionsList(sessions);
    } catch (err) {
      setError(err.message || "Failed to start session.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitClarifications = async (e) => {
    e.preventDefault();
    if (!currentSession) return;
    setBusy(true);
    setError("");
    try {
      const updated = await api.submitClarifications(currentSession.session_id, answers, userId);
      setCurrentSession(updated);
      const mem = await api.getMemory(userId);
      setMemory(mem);
    } catch (err) {
      setError(err.message || "Failed to submit answers.");
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteStep = async (stepNumber) => {
    if (!currentSession) return;
    setBusy(true);
    setError("");
    try {
      const updated = await api.completeStep(currentSession.session_id, stepNumber, userId);
      setCurrentSession(updated);
    } catch (err) {
      setError(err.message || "Failed to complete step.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitFeedback = async (rating, comment, stepNumber) => {
    if (!currentSession) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updatedMem = await api.submitFeedback(
        currentSession.session_id,
        rating,
        comment,
        stepNumber,
        userId
      );
      setMemory(updatedMem);
      setNotice("Feedback saved to Long-Term Memory! Future sessions will adapt automatically.");
    } catch (err) {
      setError(err.message || "Failed to save feedback.");
    } finally {
      setBusy(false);
    }
  };

  const handleAskStepHelp = async (stepNumber, question) => {
    if (!currentSession) return null;
    setBusy(true);
    setError("");
    try {
      return await api.askStepHelp(currentSession.session_id, stepNumber, question, userId);
    } catch (err) {
      setError(err.message || "Could not get step help.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const sessionCount = memory?.session_count || 0;
  const totalSteps = sessionsList.reduce((acc, s) => acc + (s.plan_steps?.length || 0), 0);
  const completedSteps = sessionsList.reduce(
    (acc, s) => acc + (s.plan_steps || []).filter((st) => st.completed).length,
    0
  );
  const stepPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const learnedCount = memory?.learned_rules?.length || 0;
  const adaptationStage =
    sessionCount >= 5
      ? "Session 5+ Personalized"
      : sessionCount >= 2
      ? "Learning from Feedback"
      : "Session 1 Baseline";

  return (
    <div>
      <section className="hero-banner">
        <div>
          <div className="hero-badge">
            <span className="hero-dot" />
            <span>Track 2 Sidekick • Adaptive AI Active</span>
          </div>
          <h1 style={{ margin: "0 0 0.35rem", fontSize: "1.75rem" }}>
            Welcome, {userName || "Explorer"}
          </h1>
          <p style={{ margin: 0, opacity: 0.9, maxWidth: "600px" }}>
            Your FocusFlow Sidekick asks before assuming, guides you step by step, and
            remembers your feedback across sessions.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "0.82rem", opacity: 0.85 }}>Current Mode</div>
          <div style={{ fontSize: "1.15rem", fontWeight: 700 }}>{adaptationStage}</div>
        </div>
      </section>

      <div className="grid-4 animate-in">
        <div className="stat-card">
          <div className="stat-label">Total Sessions</div>
          <div className="stat-value">{sessionCount}</div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            {sessionCount < 5 ? `${5 - sessionCount} more to Session 5` : "Milestone reached"}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Steps Completed</div>
          <div className="stat-value">
            {completedSteps} / {totalSteps}
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${stepPct}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Learned Rules</div>
          <div className="stat-value">{learnedCount}</div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            Saved in MongoDB Memory
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Sidekick Mode</div>
          <div className="stat-value" style={{ fontSize: "1.05rem", marginTop: "0.2rem" }}>
            {adaptationStage}
          </div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            {Object.keys(memory?.known_preferences || {}).length} preferences known
          </div>
        </div>
      </div>

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">1. Ask Before Assuming</div>
          <div className="muted" style={{ fontSize: "0.84rem" }}>
            Asks clarifying questions first until your preferences are known.
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">2. Guide Step by Step</div>
          <div className="muted" style={{ fontSize: "0.84rem" }}>
            Breaks every goal into timed, actionable steps with AI help.
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">3. Learn from Feedback</div>
          <div className="muted" style={{ fontSize: "0.84rem" }}>
            Turns your step ratings into permanent adaptation rules.
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">4. Long-Term Memory</div>
          <div className="muted" style={{ fontSize: "0.84rem" }}>
            Remembers your style across sessions in MongoDB Atlas.
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error} <button className="btn btn-secondary" style={{marginLeft:".5rem"}} onClick={refreshState}>Retry</button></div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="workspace-layout">
        <div>
          <section className="card">
            <h2>Start a New Goal Session</h2>
            <form onSubmit={handleStartSession}>
              <div className="form-group">
                <label htmlFor="goal-input">What do you want to accomplish?</label>
                <input
                  id="goal-input"
                  className="input"
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g., Learn React hooks, Build a FastAPI app, Prepare for DBMS exam"
                />
              </div>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Sidekick is thinking..." : "Start Session"}
              </button>
              <div className="chip-list" style={{ marginTop: "0.75rem" }}>
                {SAMPLE_GOALS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: "0.3rem 0.7rem", fontSize: "0.82rem" }}
                    onClick={() => setGoal(sample)}
                  >
                    Try: {sample}
                  </button>
                ))}
              </div>
            </form>
          </section>

          {sessionsList.length > 0 && (
            <section className="card">
              <h3>Your Sessions ({sessionsList.length})</h3>
              <div className="chip-list">
                {sessionsList.map((s) => (
                  <button
                    key={s.session_id}
                    type="button"
                    className={`btn ${
                      currentSession?.session_id === s.session_id ? "btn-primary" : "btn-secondary"
                    }`}
                    style={{ padding: "0.35rem 0.75rem", fontSize: "0.84rem" }}
                    onClick={() => setCurrentSession(s)}
                  >
                    #{s.session_number}: {s.goal}
                  </button>
                ))}
              </div>
            </section>
          )}

          {currentSession?.status === "needs_clarification" && (
            <section className="card">
              <h2>Before I Assume — Quick Questions (Session #{currentSession.session_number})</h2>
              <p className="muted">
                Goal: <strong>{currentSession.goal}</strong>. Pick an option or type your own answer so I can tailor your plan.
              </p>
              <form onSubmit={handleSubmitClarifications}>
                {(currentSession.clarifying_questions || []).map((q, idx) => {
                  const qLower = q.toLowerCase();
                  const options =
                    qLower.includes("experience") || qLower.includes("level")
                      ? ["Beginner", "Intermediate", "Advanced"]
                      : qLower.includes("time") || qLower.includes("minute") || qLower.includes("hour")
                      ? ["10-15 min/day", "30 min/day", "1 hour/day"]
                      : qLower.includes("style") || qLower.includes("prefer")
                      ? ["Short & practical", "Step-by-step examples", "Detailed explanations"]
                      : ["Keep it short", "Give examples", "Explain simply"];
                  return (
                    <div key={idx} className="form-group">
                      <label>{q}</label>
                      <div className="chip-list" style={{ marginBottom: ".55rem" }}>
                        {options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={`option-chip ${answers[q] === opt ? "selected" : ""}`}
                            onClick={() => setAnswers({ ...answers, [q]: opt })}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      <input
                        className="input"
                        type="text"
                        required
                        value={answers[q] || ""}
                        onChange={(e) => setAnswers({ ...answers, [q]: e.target.value })}
                        placeholder="Or type your own answer..."
                      />
                    </div>
                  );
                })}
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  {busy ? "Building Personalized Plan..." : "Create My Step-by-Step Plan"}
                </button>
              </form>
            </section>
          )}

          <StepGuideCard
            session={currentSession}
            onCompleteStep={handleCompleteStep}
            onSubmitFeedback={handleSubmitFeedback}
            onAskStepHelp={handleAskStepHelp}
            busy={busy}
          />
        </div>

        <MemorySidebar memory={memory} />
      </div>
    </div>
  );
}
