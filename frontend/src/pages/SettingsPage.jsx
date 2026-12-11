import React, { useState } from "react";
import { api } from "../api/client";

const ACCENTS = ["#4f46e5", "#14b8a6", "#2563eb", "#db2777", "#ea580c", "#16a34a"];

export default function SettingsPage({ theme, setTheme, accent, setAccent, userId, onCleared }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const handleClearAll = async () => {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await api.resetMemory(userId);
      await api.clearChatHistory(userId).catch(() => {});
      localStorage.removeItem("focusflow_chat_feedback");
      setMsg("All Sidekick data was cleared. You can start fresh from Session 1.");
      setConfirmReset(false);
      if (onCleared) onCleared();
    } catch (err) {
      setError(err.message || "Failed to clear data.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: "1.25rem" }}>
        <h1 style={{ margin: "0 0 0.25rem" }}>Settings</h1>
        <p className="muted" style={{ margin: 0 }}>Customize the app appearance and manage your data.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <section className="card">
        <h2>Appearance</h2>
        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600 }}>Dark mode</div>
            <div className="muted" style={{ fontSize: ".84rem" }}>Switch between dark and light theme. Default is dark.</div>
          </div>
          <button
            type="button"
            className={`toggle ${theme === "dark" ? "on" : ""}`}
            aria-label="Toggle dark mode"
            aria-pressed={theme === "dark"}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <span className="toggle-knob" />
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600 }}>Accent color</div>
            <div className="muted" style={{ fontSize: ".84rem" }}>Used for buttons, highlights, and active states.</div>
          </div>
          <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
            {ACCENTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Set accent ${c}`}
                onClick={() => setAccent(c)}
                style={{
                  width: 30, height: 30, borderRadius: 999, border: accent === c ? "3px solid var(--text)" : "2px solid transparent",
                  background: c, cursor: "pointer", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.25)"
                }}
              />
            ))}
            <input
              type="color"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              title="Custom accent color"
              style={{ width: 38, height: 30, border: "1px solid var(--border)", borderRadius: 8, background: "transparent", padding: 0 }}
            />
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Data</h2>
        <div className="settings-row">
          <div>
            <div style={{ fontWeight: 600 }}>Clear all data</div>
            <div className="muted" style={{ fontSize: ".84rem" }}>
              Resets long-term memory, sessions, and chat history for this account (server-side). This cannot be undone.
            </div>
          </div>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>Clear all data</button>
        </div>
      </section>

      {confirmReset && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal">
            <h3 style={{ marginTop: 0 }}>Reset all Sidekick data?</h3>
            <p className="muted">This will delete your memory, learned rules, sessions, and chat history for <strong>{userId}</strong>. You'll start from Session 1.</p>
            <div style={{ display: "flex", gap: ".6rem", justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmReset(false)} disabled={busy}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleClearAll} disabled={busy}>{busy ? "Clearing..." : "Yes, clear everything"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
