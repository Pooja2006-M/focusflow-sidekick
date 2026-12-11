import React, { useEffect, useState } from "react";
import { api } from "../api/client";

function avgStepLength(session) {
  const steps = session?.plan_steps || [];
  if (!steps.length) return 0;
  const total = steps.reduce((acc, s) => acc + ((s.instruction || "").length + (s.example_or_tip || "").length), 0);
  return Math.round(total / steps.length);
}

export default function SessionComparisonPage({ userId }) {
  const [comparison, setComparison] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setError("");
    api
      .getComparison(userId)
      .then(setComparison)
      .catch((err) => setError(err.message || "Failed to load comparison."))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [userId]);

  const renderSessionSummary = (title, session) => (
    <section className="card">
      <h2>{title}</h2>
      {!session ? (
        <p className="muted">Not available yet. Run more sessions to see this comparison.</p>
      ) : (
        <>
          <p><strong>Goal:</strong> {session.goal}</p>
          <p><strong>Clarifying Questions Asked:</strong> {session.clarifying_questions?.length || 0}</p>
          {session.adaptation_explanation && <div className="alert alert-info">{session.adaptation_explanation}</div>}
          <h3>Plan Steps ({session.plan_steps?.length || 0})</h3>
          {(session.plan_steps || []).map((step) => (
            <div key={step.step_number} className="step-card">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>Step {step.step_number}: {step.title}</strong>
                <span className="chip">{step.estimated_minutes} min</span>
              </div>
              <p style={{ margin: "0.4rem 0 0" }}>{step.instruction}</p>
            </div>
          ))}
        </>
      )}
    </section>
  );

  const s1 = comparison?.session_1;
  const s5 = comparison?.session_5_or_latest;
  const feedback = comparison?.feedback_history || [];
  const negForSession = (sessionNumber) => feedback.filter((f) => f.session_number === sessionNumber && f.rating !== "worked").length;
  const rulesForSession = (session) => (session?.memory_used?.length || 0);
  const rows = [
    { label: "Clarifying questions asked", s1: s1 ? (s1.clarifying_questions?.length || 0) : "—", s5: s5 ? (s5.clarifying_questions?.length || 0) : "—" },
    { label: "Negative feedback count (that session)", s1: s1 ? negForSession(s1.session_number) : "—", s5: s5 ? negForSession(s5.session_number) : "—" },
    { label: "Rules applied / memory used", s1: s1 ? rulesForSession(s1) : "—", s5: s5 ? rulesForSession(s5) : "—" },
    { label: "Avg step content length (chars)", s1: s1 ? avgStepLength(s1) : "—", s5: s5 ? avgStepLength(s5) : "—" },
    { label: "First step time (min)", s1: s1?.plan_steps?.[0]?.estimated_minutes ?? "—", s5: s5?.plan_steps?.[0]?.estimated_minutes ?? "—" },
  ];

  return (
    <div>
      <div style={{ marginBottom: "1.25rem", display:"flex", justifyContent:"space-between", gap:"1rem", flexWrap:"wrap", alignItems:"center" }}>
        <div>
          <h1 style={{ margin: "0 0 0.25rem" }}>Session 1 vs Session 5 Comparison</h1>
          <p className="muted" style={{ margin: 0 }}>
            Proof that the Sidekick adapts based on feedback and long-term memory.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load}>Refresh</button>
      </div>

      {error && <div className="alert alert-error">{error} <button className="btn btn-secondary" style={{marginLeft:".5rem"}} onClick={load}>Retry</button></div>}
      {loading && <div className="card"><p className="muted" style={{margin:0}}>Loading comparison...</p></div>}

      {!loading && comparison && (
        <>
          <section className="card">
            <h3>What changed since last time (and why)</h3>
            <p style={{ marginTop: 0 }}>{comparison.why_it_changed}</p>
            {comparison.session_5_or_latest?.adaptation_explanation && (
              <div className="alert alert-info" style={{ marginBottom: ".75rem" }}>
                <strong>Latest session note:</strong> {comparison.session_5_or_latest.adaptation_explanation}
              </div>
            )}
            <div className="chip-list">
              {(comparison.learned_rules || []).map((r, idx) => (
                <span key={idx} className="chip chip-warning">{r}</span>
              ))}
              {(!comparison.learned_rules || comparison.learned_rules.length === 0) && (
                <span className="muted">No learned rules yet. Give feedback to see adaptation.</span>
              )}
            </div>
          </section>

          <section className="card">
            <h3 style={{ marginTop: 0 }}>Session 1 vs Session 5 (metrics)</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".92rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: ".65rem", borderBottom: "1px solid var(--border)" }}>Metric</th>
                    <th style={{ textAlign: "left", padding: ".65rem", borderBottom: "1px solid var(--border)" }}>Session 1 (baseline)</th>
                    <th style={{ textAlign: "left", padding: ".65rem", borderBottom: "1px solid var(--border)" }}>Session {s5?.session_number || 5} (adapted)</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <td style={{ padding: ".65rem", borderBottom: "1px solid var(--border)", fontWeight: 600 }}>{row.label}</td>
                      <td style={{ padding: ".65rem", borderBottom: "1px solid var(--border)" }}>{String(row.s1)}</td>
                      <td style={{ padding: ".65rem", borderBottom: "1px solid var(--border)" }}>{String(row.s5)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted" style={{ marginBottom: 0, marginTop: ".75rem", fontSize: ".8rem" }}>
              “Rules applied / memory used” comes from the session’s stored memory usage. Learned rules total: {(comparison.learned_rules || []).length}.
            </p>
          </section>

          <div className="grid-2">
            {renderSessionSummary("Session 1 (Baseline)", comparison.session_1)}
            {renderSessionSummary(`Session ${comparison.session_5_or_latest?.session_number || "5"} (Adapted)`, comparison.session_5_or_latest)}
          </div>
        </>
      )}
    </div>
  );
}
