import React from "react";

export default function MemorySidebar({ memory }) {
  if (!memory) {
    return (
      <aside className="card">
        <h3>Long-Term Memory</h3>
        <p className="muted">Loading memory...</p>
      </aside>
    );
  }

  const prefs = Object.entries(memory.known_preferences || {});
  const rules = memory.learned_rules || [];

  return (
    <aside className="card">
      <h3>Long-Term Memory</h3>
      <p className="muted" style={{ marginTop: 0 }}>
        Sessions completed/started: <strong>{memory.session_count || 0}</strong>
      </p>

      <div style={{ marginBottom: "1rem" }}>
        <strong>Known Preferences</strong>
        {prefs.length === 0 ? (
          <p className="muted">No preferences learned yet (Session 1).</p>
        ) : (
          <ul style={{ paddingLeft: "1.1rem", margin: "0.4rem 0" }}>
            {prefs.map(([k, v]) => (
              <li key={k} className="muted">
                <strong>{k}:</strong> {v}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <strong>Learned Rules from Feedback</strong>
        {rules.length === 0 ? (
          <p className="muted">Give feedback on a step to teach the Sidekick.</p>
        ) : (
          <div className="chip-list" style={{ marginTop: "0.45rem" }}>
            {rules.map((rule, idx) => (
              <span key={idx} className="chip chip-warning">
                {rule}
              </span>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
