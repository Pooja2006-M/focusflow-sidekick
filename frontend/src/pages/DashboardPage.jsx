import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";

export default function DashboardPage({ userId, userName, onNavigate }) {
  const [memory, setMemory] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingKey, setEditingKey] = useState("");
  const [editValue, setEditValue] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [mem, sess, comp] = await Promise.all([
        api.getMemory(userId),
        api.listSessions(userId),
        api.getComparison(userId),
      ]);
      setMemory(mem);
      setSessions(sess);
      setComparison(comp);
    } catch (err) {
      setError(err.message || "Could not load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [userId]);

  const latest = sessions.length ? sessions[sessions.length - 1] : null;
  const currentStep = latest?.plan_steps?.find((s) => !s.completed) || latest?.plan_steps?.[latest?.plan_steps?.length - 1] || null;
  const totalSteps = latest?.plan_steps?.length || 0;
  const doneSteps = (latest?.plan_steps || []).filter((s) => s.completed).length;
  const progress = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0;
  const sessionNumber = Math.max(memory?.session_count || 0, latest?.session_number || 0, 1);
  const prefs = Object.entries(memory?.known_preferences || {});
  const recentFeedback = (memory?.feedback_history || []).slice(-3).reverse();

  const stageLabel = useMemo(() => {
    if (!latest) return "No active goal yet";
    if (latest.status === "needs_clarification") return "Stage 1: Clarify your goal";
    if (latest.status === "completed") return "Completed";
    const idx = (latest.current_step_index ?? 0) + 1;
    return `Stage ${idx} of ${totalSteps}: ${currentStep?.title || "In progress"}`;
  }, [latest, totalSteps, currentStep]);

  const handleDeletePref = async (key) => {
    try {
      const updated = await api.deletePreference(key, userId);
      setMemory(updated);
    } catch (err) { setError(err.message); }
  };

  const handleSavePref = async (key) => {
    try {
      const updated = await api.updatePreference(key, editValue, userId);
      setMemory(updated);
      setEditingKey("");
      setEditValue("");
    } catch (err) { setError(err.message); }
  };

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-badge"><span className="hero-dot" />Adaptive Sidekick • Session {sessionNumber}</div>
          <h1 style={{ margin: "0 0 0.35rem", fontSize: "1.8rem" }}>Welcome back, {userName || "there"}</h1>
          <p style={{ margin: 0, opacity: 0.92, maxWidth: 640 }}>
            Your assistant remembers your preferences, guides you step by step, and adapts based on your feedback.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: ".82rem", opacity: .85 }}>Session</div>
          <div style={{ fontSize: "2rem", fontWeight: 800 }}>#{sessionNumber}</div>
        </div>
      </section>

      {error && <div className="alert alert-error">{error} <button className="btn btn-secondary" style={{marginLeft:".5rem"}} onClick={load}>Retry</button></div>}
      {loading && <div className="card"><p className="muted" style={{margin:0}}>Loading your dashboard...</p></div>}

      {!loading && (
        <>
          <div className="grid-2">
            <section className="card">
              <h2 style={{ marginBottom: ".25rem" }}>Current goal</h2>
              {!latest ? (
                <div className="empty-state">
                  <p style={{ marginTop: 0 }}>No goals yet. Create your first one to get a personalized plan.</p>
                  <button className="btn btn-primary" onClick={() => onNavigate("goals")}>Create your first goal</button>
                </div>
              ) : (
                <>
                  <p style={{ marginTop: 0, fontWeight: 600, fontSize: "1.05rem" }}>{latest.goal}</p>
                  <p className="muted" style={{ margin: "0 0 .35rem" }}>{stageLabel}</p>
                  <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem" }} className="muted">
                    <span>{doneSteps} of {totalSteps} steps complete</span>
                    <span>{progress}%</span>
                  </div>
                  <div style={{ marginTop: ".9rem", display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
                    <span className="chip">{latest.status === "needs_clarification" ? "Needs clarification" : latest.status === "completed" ? "Completed" : "In progress"}</span>
                    {latest.memory_used?.slice(0,2).map((m, i) => <span key={i} className="chip chip-accent">Memory: {m}</span>)}
                  </div>
                </>
              )}
            </section>

            <section className="card">
              <h2 style={{ marginBottom: ".25rem" }}>Next step</h2>
              {!latest ? (
                <p className="muted">Your next step will appear here after you create a goal.</p>
              ) : latest.status === "needs_clarification" ? (
                <>
                  <p className="muted">The Sidekick needs a few clarifying answers before building your plan.</p>
                  <button className="btn btn-primary" onClick={() => onNavigate("goals")}>Continue where you left off</button>
                </>
              ) : currentStep && !currentStep.completed ? (
                <>
                  <div className="step-card active-step" style={{ marginBottom: ".9rem" }}>
                    <div className="stepper-num">Next up</div>
                    <div style={{ fontWeight: 700 }}>{currentStep.title}</div>
                    <p className="muted" style={{ margin: ".3rem 0 0" }}>{currentStep.instruction}</p>
                  </div>
                  <button className="btn btn-primary" onClick={() => onNavigate("goals")}>Continue where you left off</button>
                </>
              ) : (
                <>
                  <p className="muted">You've completed the current plan. Start a new goal when you're ready.</p>
                  <button className="btn btn-primary" onClick={() => onNavigate("goals")}>Start a new goal</button>
                </>
              )}
            </section>
          </div>

          <section className="card">
            <div style={{ display:"flex", justifyContent:"space-between", gap:"1rem", alignItems:"center", flexWrap:"wrap" }}>
              <h2 style={{ margin: 0 }}>Stages</h2>
              {latest && <span className="muted">{latest.goal}</span>}
            </div>
            {!latest?.plan_steps?.length ? (
              <div className="empty-state" style={{ marginTop: ".9rem" }}>No stages yet. When you create a goal, your plan stages will show up here.</div>
            ) : (
              <div className="stepper" style={{ marginTop: ".9rem" }}>
                {latest.plan_steps.map((s, i) => {
                  const isCurrent = !s.completed && (latest.plan_steps.findIndex(x=>!x.completed) === i);
                  const cls = s.completed ? "done" : isCurrent ? "current" : "";
                  return (
                    <div key={s.step_number} className={`stepper-item ${cls}`}>
                      <div className="stepper-num">{s.completed ? "Done" : isCurrent ? "Current" : "Upcoming"}</div>
                      <div className="stepper-title">{i + 1}. {s.title}</div>
                      <div className="muted" style={{ fontSize: ".78rem", marginTop: ".2rem" }}>{s.estimated_minutes} min</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid-2">
            <section className="card">
              <div style={{ display:"flex", justifyContent:"space-between", gap:".75rem", alignItems:"center", flexWrap:"wrap" }}>
                <h2 style={{ margin: 0 }}>What I've learned about you</h2>
                <button className="btn btn-secondary" style={{ padding:".35rem .7rem", fontSize:".82rem" }} onClick={() => onNavigate("memory")}>Open Memory</button>
              </div>
              <p className="muted" style={{ marginTop: ".35rem" }}>Preferences and patterns saved from your feedback. You can edit or remove them.</p>
              {prefs.length === 0 && (!memory?.learned_rules?.length) ? (
                <div className="empty-state">No preferences learned yet. Start a session and share feedback so your Sidekick can adapt.</div>
              ) : (
                <div>
                  {prefs.map(([k, v]) => (
                    <div key={k} className="memory-item">
                      <div style={{ minWidth: 0 }}>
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
                            <button className="btn btn-secondary" style={{padding:".3rem .55rem"}} onClick={() => handleSavePref(k)}>Save</button>
                            <button className="btn btn-ghost" onClick={() => setEditingKey("")}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <button className="btn btn-ghost" onClick={() => { setEditingKey(k); setEditValue(v); }}>Edit</button>
                            <button className="btn btn-ghost" onClick={() => handleDeletePref(k)}>Remove</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {memory?.learned_rules?.length > 0 && (
                    <div style={{ marginTop: ".9rem" }}>
                      <div style={{ fontSize: ".82rem", fontWeight: 700, marginBottom: ".45rem", color: "var(--muted)" }}>LEARNED RULES</div>
                      <div className="chip-list">
                        {memory.learned_rules.slice(0, 4).map((r, i) => <span key={i} className="chip chip-warning">{r}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="card">
              <div style={{ display:"flex", justifyContent:"space-between", gap:".75rem", alignItems:"center", flexWrap:"wrap" }}>
                <h2 style={{ margin: 0 }}>Recent feedback</h2>
                <button className="btn btn-secondary" style={{ padding:".35rem .7rem", fontSize:".82rem" }} onClick={() => onNavigate("feedback")}>View all</button>
              </div>
              <p className="muted" style={{ marginTop: ".35rem" }}>Your latest feedback that shapes how the Sidekick responds.</p>
              {recentFeedback.length === 0 ? (
                <div className="empty-state">No feedback yet. Rate a step or a chat reply to teach your Sidekick.</div>
              ) : (
                recentFeedback.map((fb, idx) => (
                  <div key={idx} className="list-row">
                    <div>
                      <div style={{ display:"flex", gap:".5rem", alignItems:"center", marginBottom: ".2rem" }}>
                        <span className="chip" style={{ fontSize: ".72rem" }}>{fb.rating === "worked" ? "Positive" : "Needs change"}</span>
                        <strong style={{ fontSize: ".9rem" }}>Session #{fb.session_number}</strong>
                        <span className="chip chip-warning">{fb.rating}</span>
                      </div>
                      {fb.comment && <div className="muted" style={{ fontSize: ".84rem" }}>"{fb.comment}"</div>}
                      <div className="muted" style={{ fontSize: ".8rem", marginTop: ".2rem" }}>Learned: {fb.learned_rule}</div>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>

          <section className="card">
            <h2 style={{ marginTop: 0 }}>Demo script (Session 1 → Session 5)</h2>
            <ol style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--muted)" }}>
              <li><strong>Session 1:</strong> Go to <em>Goals</em> → type <code>Learn Python</code> → Start Session. Answer clarifying questions.</li>
              <li>On the first step, click <strong>Too Long (&lt;15m)</strong> and/or <strong>Too Theoretical</strong> (add a note if you want). This saves rules to memory.</li>
              <li>Create a few more sessions (e.g. <code>React Props</code>, <code>React State</code>, <code>React Effects</code>) and give similar feedback.</li>
              <li><strong>Session 5:</strong> Start goal <code>Learn React Hooks</code>. The Sidekick should skip known questions and show shorter, hands-on steps.</li>
              <li>Open <em>Session Comparison</em> to see the Session 1 vs Session 5 table and “what changed”.</li>
            </ol>
          </section>

          <section className="card">
            <div style={{ display:"flex", justifyContent:"space-between", gap:".75rem", alignItems:"center", flexWrap:"wrap" }}>
              <h2 style={{ margin: 0 }}>Session history</h2>
              <button className="btn btn-secondary" style={{ padding:".35rem .7rem", fontSize:".82rem" }} onClick={() => onNavigate("compare")}>Compare sessions</button>
            </div>
            {sessions.length === 0 ? (
              <div className="empty-state" style={{ marginTop: ".9rem" }}>No sessions yet. Your session history will appear here.</div>
            ) : (
              <div style={{ marginTop: ".5rem" }}>
                {[...sessions].reverse().slice(0, 6).map((s, idx, arr) => {
                  const prev = arr[idx + 1];
                  let changed = "First session — baseline behavior.";
                  if (prev) {
                    const prevMins = prev.plan_steps?.[0]?.estimated_minutes;
                    const curMins = s.plan_steps?.[0]?.estimated_minutes;
                    if (s.adaptation_explanation) changed = s.adaptation_explanation;
                    else if (prevMins && curMins && prevMins !== curMins) changed = `Step timing changed from ${prevMins} to ${curMins} min based on feedback.`;
                    else changed = "Continued learning from your preferences and feedback.";
                  } else if (s.adaptation_explanation) {
                    changed = s.adaptation_explanation;
                  }
                  return (
                    <div key={s.session_id} className="list-row">
                      <div>
                        <div style={{ display:"flex", gap:".5rem", alignItems:"center", flexWrap:"wrap" }}>
                          <strong>Session #{s.session_number}</strong>
                          <span className="chip">{s.status}</span>
                          <span className="muted" style={{ fontSize: ".8rem" }}>{new Date(s.created_at).toLocaleString()}</span>
                        </div>
                        <div style={{ marginTop: ".2rem" }}>{s.goal}</div>
                        <div className="muted" style={{ fontSize: ".83rem", marginTop: ".25rem" }}>
                          <strong>What changed since last time:</strong> {changed}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {comparison?.why_it_changed && (
              <div className="alert alert-info" style={{ marginTop: "1rem", marginBottom: 0 }}>
                <strong>Latest adaptation note:</strong> {comparison.why_it_changed}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
