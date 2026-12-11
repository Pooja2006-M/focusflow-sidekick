import React, { useEffect, useState } from "react";

export default function FocusToolsPage({ userId }) {
  const notesKey = `focusflow_notes_${userId}`;
  const [minutesPreset, setMinutesPreset] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [running, setRunning] = useState(false);
  const [notes, setNotes] = useState(() => localStorage.getItem(notesKey) || "");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const selectPreset = (mins) => {
    setRunning(false);
    setMinutesPreset(mins);
    setSecondsLeft(mins * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleSaveNotes = () => {
    localStorage.setItem(notesKey, notes);
    setSavedMsg("Notes saved locally!");
    setTimeout(() => setSavedMsg(""), 2000);
  };

  return (
    <div>
      <section className="hero-banner">
        <div>
          <div className="hero-badge">
            <span className="hero-dot" />
            <span>Focus Mode • Execution Toolkit</span>
          </div>
          <h1 style={{ margin: "0 0 0.3rem", fontSize: "1.65rem" }}>
            Focus Timer & Learning Notes
          </h1>
          <p style={{ margin: 0, opacity: 0.9 }}>
            Stay focused on one Sidekick step at a time and capture key takeaways.
          </p>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Step Focus Timer</h2>
          <p className="muted">Pick a duration matching your Sidekick step:</p>
          <div className="chip-list" style={{ marginBottom: "0.75rem" }}>
            {[10, 15, 25].map((m) => (
              <button
                key={m}
                type="button"
                className={`btn ${minutesPreset === m ? "btn-primary" : "btn-secondary"}`}
                style={{ padding: "0.4rem 0.85rem", fontSize: "0.85rem" }}
                onClick={() => selectPreset(m)}
              >
                {m} min
              </button>
            ))}
          </div>

          <div className="timer-display">
            {mm}:{ss}
          </div>

          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRunning(!running)}
            >
              {running ? "Pause Timer" : "Start Focus"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => selectPreset(minutesPreset)}
            >
              Reset
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Key Takeaways Scratchpad</h2>
          <p className="muted">Jot down code snippets, commands, or notes as you complete steps.</p>
          {savedMsg && <div className="alert alert-success">{savedMsg}</div>}
          <textarea
            className="textarea"
            rows={8}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write what you learned in this session..."
          />
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: "0.75rem" }}
            onClick={handleSaveNotes}
          >
            Save Notes
          </button>
        </section>
      </div>
    </div>
  );
}
