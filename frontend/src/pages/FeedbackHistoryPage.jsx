import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";

export default function FeedbackHistoryPage({ userId }) {
  const [memory, setMemory] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tag, setTag] = useState("all");
  const [date, setDate] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        setMemory(await api.getMemory(userId));
      } catch (err) {
        setError(err.message || "Failed to load feedback history.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  const items = memory?.feedback_history || [];
  const tags = useMemo(() => ["all", ...Array.from(new Set(items.map((i) => i.rating)))], [items]);
  const filtered = items.filter((fb) => {
    const tagOk = tag === "all" || fb.rating === tag;
    const dateOk = !date || (fb.created_at || "").slice(0, 10) === date;
    return tagOk && dateOk;
  }).reverse();

  return (
    <div>
      <div style={{ marginBottom: "1.25rem" }}>
        <h1 style={{ margin: "0 0 0.25rem" }}>Feedback History</h1>
        <p className="muted" style={{ margin: 0 }}>All feedback you gave the Sidekick. Filter by tag or date.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="card"><p className="muted" style={{ margin: 0 }}>Loading feedback...</p></div>}

      {!loading && (
        <section className="card">
          <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap", marginBottom: "1rem" }}>
            <div style={{ minWidth: 180 }}>
              <label style={{ display:"block", fontSize:".82rem", fontWeight:600, marginBottom:".3rem" }}>Filter by tag</label>
              <select className="select" value={tag} onChange={(e) => setTag(e.target.value)}>
                {tags.map((t) => <option key={t} value={t}>{t === "all" ? "All tags" : t}</option>)}
              </select>
            </div>
            <div style={{ minWidth: 180 }}>
              <label style={{ display:"block", fontSize:".82rem", fontWeight:600, marginBottom:".3rem" }}>Filter by date</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div style={{ alignSelf: "flex-end" }}>
              <button className="btn btn-secondary" type="button" onClick={() => { setTag("all"); setDate(""); }}>Clear filters</button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              {items.length === 0
                ? "No feedback yet. Give feedback on a step or chat reply and it will appear here."
                : "No feedback matches the selected filters."}
            </div>
          ) : (
            filtered.map((fb, idx) => (
              <div key={idx} className="list-row">
                <div>
                  <div style={{ display:"flex", gap:".5rem", alignItems:"center", flexWrap:"wrap", marginBottom: ".25rem" }}>
                    <span className="chip" style={{ fontSize: ".72rem" }}>{fb.rating === "worked" ? "Positive" : "Needs change"}</span>
                    <strong>Session #{fb.session_number}</strong>
                    {fb.step_number != null && <span className="muted" style={{ fontSize: ".82rem" }}>Step {fb.step_number}</span>}
                    <span className="chip chip-warning">{fb.rating}</span>
                  </div>
                  {fb.comment && <div style={{ marginBottom: ".2rem" }}>"{fb.comment}"</div>}
                  <div className="muted" style={{ fontSize: ".83rem" }}><strong>Rule learned:</strong> {fb.learned_rule}</div>
                  <div className="muted" style={{ fontSize: ".78rem", marginTop: ".2rem" }}>{fb.created_at ? new Date(fb.created_at).toLocaleString() : ""}</div>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
