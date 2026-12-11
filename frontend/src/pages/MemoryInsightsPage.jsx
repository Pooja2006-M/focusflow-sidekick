import React, { useEffect, useState } from "react";
import { api } from "../api/client";

export default function MemoryInsightsPage({ userId }) {
  const [memory, setMemory] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingKey, setEditingKey] = useState("");
  const [editValue, setEditValue] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const loadMemory = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getMemory(userId);
      setMemory(data);
    } catch (err) {
      setError(err.message || "Failed to load memory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadMemory(); }, [userId]);

  const handleReset = async () => {
    setError("");
    setNotice("");
    try {
      await api.resetMemory(userId);
      setConfirmReset(false);
      setNotice("Long-term memory and sessions reset. Ready for a fresh Session 1 demo.");
      loadMemory();
    } catch (err) {
      setError(err.message || "Failed to reset memory.");
    }
  };

  const savePref = async (key) => {
    try {
      setMemory(await api.updatePreference(key, editValue, userId));
      setEditingKey("");
      setEditValue("");
    } catch (err) { setError(err.message); }
  };
  const deletePref = async (key) => {
    try { setMemory(await api.deletePreference(key, userId)); } catch (err) { setError(err.message); }
  };
  const deleteRule = async (rule) => {
    try { setMemory(await api.deleteRule(rule, userId)); } catch (err) { setError(err.message); }
  };

  const prefs = Object.entries(memory?.known_preferences || {});

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <div>
          <h1 style={{ margin: "0 0 0.25rem" }}>Memory</h1>
          <p className="muted" style={{ margin: 0 }}>
            Everything FocusFlow Sidekick remembers about you. Edit or remove items anytime.
          </p>
        </div>
        <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>
          Reset memory
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {loading && <div className="card"><p className="muted" style={{margin:0}}>Loading memory...</p></div>}

      {!loading && memory && (
        <div className="grid-2">
          <section className="card">
            <h2>Known preferences ({prefs.length})</h2>
            <p className="muted" style={{ marginTop: 0 }}>Saved from your clarifying answers and profile details.</p>
            {prefs.length === 0 ? (
              <div className="empty-state">No preferences saved yet. Start a goal and answer the Sidekick's questions.</div>
            ) : (
              prefs.map(([k, v]) => (
                <div key={k} className="memory-item">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: ".8rem", color: "var(--muted)", marginBottom: ".15rem" }}>{k}</div>
                    {editingKey === k ? (
                      <input className="input inline-input" value={editValue} onChange={(e) => setEditValue(e.target.value)} />
                    ) : (
                      <div style={{ fontWeight: 600 }}>{v}</div>
                    )}
                  </div>
                  <div className="memory-actions">
                    {editingKey === k ? (
                      <>
                        <button className="btn btn-secondary" style={{ padding: ".3rem .55rem" }} onClick={() => savePref(k)}>Save</button>
                        <button className="btn btn-ghost" onClick={() => setEditingKey("")}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="btn btn-ghost" onClick={() => { setEditingKey(k); setEditValue(v); }}>Edit</button>
                        <button className="btn btn-ghost" onClick={() => deletePref(k)}>Remove</button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}

            <h3 style={{ marginTop: "1.25rem" }}>Past goals</h3>
            {memory.past_goals?.length ? (
              <div className="chip-list">
                {memory.past_goals.map((g, idx) => <span key={idx} className="chip">{g}</span>)}
              </div>
            ) : (
              <div className="empty-state">No goals yet.</div>
            )}
          </section>

          <section className="card">
            <h2>Learned rules ({memory.learned_rules?.length || 0})</h2>
            <p className="muted" style={{ marginTop: 0 }}>Patterns the Sidekick learned from your feedback.</p>
            {memory.learned_rules?.length ? (
              memory.learned_rules.map((rule, idx) => (
                <div key={idx} className="memory-item">
                  <div style={{ fontSize: ".92rem" }}>{rule}</div>
                  <div className="memory-actions">
                    <button className="btn btn-ghost" onClick={() => deleteRule(rule)}>Remove</button>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">No learned rules yet. Give feedback on a step or chat reply.</div>
            )}

            <h3 style={{ marginTop: "1.25rem" }}>Feedback summary</h3>
            <p className="muted" style={{ marginTop: 0 }}>Total feedback entries: <strong>{memory.feedback_history?.length || 0}</strong></p>
            {(memory.feedback_history || []).slice(-3).reverse().map((fb, idx) => (
              <div key={idx} className="step-card" style={{ marginBottom: ".6rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: ".5rem" }}>
                  <strong>Session #{fb.session_number}</strong>
                  <span className="chip chip-warning">{fb.rating}</span>
                </div>
                {fb.comment && <div className="muted" style={{ marginTop: ".25rem" }}>{fb.comment}</div>}
              </div>
            ))}
            {!(memory.feedback_history || []).length && <div className="empty-state">No feedback recorded yet.</div>}
          </section>
        </div>
      )}

      {confirmReset && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal">
            <h3 style={{ marginTop: 0 }}>Reset memory?</h3>
            <p className="muted">This will delete saved preferences, learned rules, feedback history, and sessions for this user. This cannot be undone.</p>
            <div style={{ display: "flex", gap: ".6rem", justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmReset(false)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleReset}>Yes, reset memory</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
