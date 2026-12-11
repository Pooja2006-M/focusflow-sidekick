import React, { useEffect, useState } from "react";

const FEATURES = [
  {
    num: "01",
    title: "Ask Before Assuming",
    desc: "Asks targeted follow-up questions before creating a plan when details are missing.",
  },
  {
    num: "02",
    title: "Guide Step by Step",
    desc: "Breaks big goals into clear, timed micro-steps with interactive AI help.",
  },
  {
    num: "03",
    title: "Learn from Feedback",
    desc: "Remembers what worked and what did not, turning ratings into permanent rules.",
  },
  {
    num: "04",
    title: "Long-Term Memory",
    desc: "Stores preferences in MongoDB so Session 5 adapts automatically to your style.",
  },
];

const DEMO_STAGES = [
  {
    step: "Stage 1",
    title: "Ask Before Assuming",
    userInput: 'Goal: "Learn React"',
    agentResponse:
      'Sidekick: "Before I build your plan — what is your current skill level, and how many minutes per day can you study?"',
    badge: "Session 1 • Clarifying",
  },
  {
    step: "Stage 2",
    title: "Guide Step by Step",
    userInput: 'Answers: "Beginner, 30 mins/day"',
    agentResponse:
      "Sidekick creates 4 sequential steps with time estimates, examples, and an interactive 'Ask Sidekick' helper on each step.",
    badge: "Action Plan Ready",
  },
  {
    step: "Stage 3",
    title: "Learn from Feedback",
    userInput: 'Feedback clicked: "Too Long (<15m)" + "Too Theoretical"',
    agentResponse:
      'Sidekick saves rules in MongoDB: "Keep every step under 15 minutes" & "Prioritize hands-on coding exercises."',
    badge: "Saved to Long-Term Memory",
  },
  {
    step: "Stage 4",
    title: "Session 5 Adapts",
    userInput: 'New Goal in Session 5: "Learn React Hooks"',
    agentResponse:
      "Sidekick skips redundant questions, builds 12-min hands-on coding micro-tasks, and explains why it adapted!",
    badge: "Session 5 • Personalized",
  },
];

export default function LandingHomePage({ onGoToLogin }) {
  const [activeStage, setActiveStage] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return undefined;
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % DEMO_STAGES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const current = DEMO_STAGES[activeStage];

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <span className="brand-badge">FF</span>
            <span>FocusFlow Sidekick</span>
          </div>
          <div className="nav-links">
            <button type="button" className="btn btn-secondary" onClick={onGoToLogin}>
              Sign In
            </button>
            <button type="button" className="btn btn-primary" onClick={onGoToLogin}>
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <section className="hero-banner">
          <div className="hero-content">
            <div className="hero-badge">
              <span className="hero-dot" />
              <span>Track 2 – Sidekick: AI Agent Hackathon</span>
            </div>
            <h1 style={{ margin: "0 0 0.45rem", fontSize: "2rem", letterSpacing: "-0.02em" }}>
              Your Adaptive AI Sidekick That Learns With You
            </h1>
            <p style={{ margin: "0 0 1.15rem", opacity: 0.92, maxWidth: "620px" }}>
              FocusFlow Sidekick asks before assuming, guides you step by step, learns from your
              feedback, and uses Long-Term Memory so every session gets smarter.
            </p>
            <button
              type="button"
              className="btn"
              style={{ background: "#ffffff", color: "#1e3a8a" }}
              onClick={onGoToLogin}
            >
              Login to AI Chatbot Dashboard →
            </button>
          </div>
          <img
            src="/sidekick-hero.jpg"
            alt="FocusFlow AI Sidekick Illustration"
            className="hero-visual"
          />
        </section>

        <section className="grid-4 animate-in">
          {FEATURES.map((f) => (
            <div key={f.num} className="stat-card">
              <span className="chip" style={{ marginBottom: "0.45rem" }}>
                {f.num}
              </span>
              <div style={{ fontWeight: 700, fontSize: "0.98rem", marginBottom: "0.25rem" }}>
                {f.title}
              </div>
              <p className="muted" style={{ margin: 0, fontSize: "0.86rem" }}>
                {f.desc}
              </p>
            </div>
          ))}
        </section>

        <section className="card animate-in">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
            <div>
              <h2 style={{ margin: 0 }}>How It Works — Live Walkthrough</h2>
              <p className="muted" style={{ margin: 0 }}>
                See how FocusFlow Sidekick evolves from Session 1 to Session 5.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: "0.84rem", padding: "0.4rem 0.85rem" }}
              onClick={() => setAutoPlay(!autoPlay)}
            >
              {autoPlay ? "Pause Demo" : "Play Demo"}
            </button>
          </div>

          <div className="walkthrough-tabs">
            {DEMO_STAGES.map((stage, idx) => (
              <button
                key={stage.step}
                type="button"
                className={`walkthrough-tab ${activeStage === idx ? "active" : ""}`}
                onClick={() => {
                  setAutoPlay(false);
                  setActiveStage(idx);
                }}
              >
                <div style={{ fontSize: "0.75rem", fontWeight: 700, opacity: 0.8 }}>
                  {stage.step}
                </div>
                <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>{stage.title}</div>
              </button>
            ))}
          </div>

          <div
            key={current.step}
            className="step-card active-step animate-in"
            style={{ padding: "1.25rem", marginBottom: 0 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <strong style={{ fontSize: "1.08rem" }}>
                {current.step} — {current.title}
              </strong>
              <span className="chip chip-success">{current.badge}</span>
            </div>
            <div className="alert alert-info" style={{ marginBottom: "0.65rem" }}>
              <strong>User:</strong> {current.userInput}
            </div>
            <div className="alert alert-success" style={{ marginBottom: 0 }}>
              <strong>{current.agentResponse}</strong>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        FocusFlow Sidekick • Track 2 – Sidekick AI Agent Hackathon
      </footer>
    </div>
  );
}
