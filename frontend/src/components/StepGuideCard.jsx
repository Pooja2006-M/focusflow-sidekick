import React, { useState } from "react";

const FEEDBACK_OPTIONS = [
  { rating: "worked", label: "Worked Well" },
  { rating: "too_long", label: "Too Long (<15m)" },
  { rating: "too_theoretical", label: "Too Theoretical" },
  { rating: "needs_examples", label: "Need More Examples" },
  { rating: "too_hard", label: "Too Hard" },
];

export default function StepGuideCard({
  session,
  onCompleteStep,
  onSubmitFeedback,
  onAskStepHelp,
  busy,
}) {
  const [comment, setComment] = useState("");
  const [helpQuestion, setHelpQuestion] = useState("");
  const [helpAnswer, setHelpAnswer] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!session || !session.plan_steps?.length) return null;

  const handleCopyPlan = async () => {
    const text = [
      `FocusFlow Sidekick — Session #${session.session_number}: ${session.goal}`,
      "",
      ...(session.plan_steps || []).map(
        (s) =>
          `Step ${s.step_number} (${s.estimated_minutes}m): ${s.title}\n${s.instruction}\nTip: ${s.example_or_tip}`
      ),
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: ".6rem", flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>
            Session #{session.session_number}: {session.goal}
          </h2>
          {session.session_number > 1 && (session.memory_used?.length > 0 || /adapt/i.test(session.adaptation_explanation || "")) && (
            <span className="badge-adapted">✨ Adapted from your feedback</span>
          )}
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: "0.3rem 0.7rem", fontSize: "0.82rem" }}
            onClick={handleCopyPlan}
          >
            {copied ? "Copied!" : "Copy Plan"}
          </button>
          <span className={`chip ${session.status === "completed" ? "chip-success" : ""}`}>
            {session.status === "completed" ? "Completed" : "In Progress"}
          </span>
        </div>
      </div>

      {session.adaptation_explanation && (
        <div className="alert alert-info" style={{ marginTop: "0.85rem" }}>
          <strong>Why this plan looks like this:</strong> {session.adaptation_explanation}
        </div>
      )}

      {session.memory_used?.length > 0 && (
        <div className="chip-list" style={{ marginBottom: "1rem" }}>
          {session.memory_used.map((m, idx) => (
            <span key={idx} className="chip">
              Memory: {m}
            </span>
          ))}
        </div>
      )}

      {(session.plan_steps || []).map((step, idx) => {
        const isCurrent = idx === session.current_step_index && !step.completed;
        const cardClass = step.completed
          ? "step-card completed-step"
          : isCurrent
          ? "step-card active-step"
          : "step-card";

        return (
          <div key={step.step_number} className={cardClass}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <strong>
                Step {step.step_number}: {step.title}
              </strong>
              <span className="chip">{step.estimated_minutes} min</span>
            </div>

            <p style={{ margin: "0.5rem 0" }}>{step.instruction}</p>

            {step.example_or_tip && (
              <p className="muted" style={{ margin: "0 0 0.7rem" }}>
                <strong>Example / Tip:</strong> {step.example_or_tip}
              </p>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
              {step.completed ? (
                <span className="chip chip-success">Step Completed</span>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => onCompleteStep(step.step_number)}
                >
                  Mark Step {step.step_number} Complete
                </button>
              )}
            </div>

            {isCurrent && (
              <div style={{ marginTop: "0.85rem", paddingTop: "0.75rem", borderTop: "1px dashed var(--border)" }}>
                <div style={{ marginBottom: "0.85rem" }}>
                  <div className="muted" style={{ fontWeight: 600 }}>
                    Stuck on Step {step.step_number}? Ask your Sidekick
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.4rem" }}>
                    <input
                      className="input"
                      type="text"
                      value={helpQuestion}
                      onChange={(e) => setHelpQuestion(e.target.value)}
                      placeholder="e.g., Give me a simpler example for this step"
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busy || !helpQuestion.trim()}
                      onClick={async () => {
                        const res = await onAskStepHelp(step.step_number, helpQuestion.trim());
                        if (res) {
                          setHelpAnswer(res);
                          setHelpQuestion("");
                        }
                      }}
                    >
                      Ask
                    </button>
                  </div>
                  {helpAnswer && helpAnswer.step_number === step.step_number && (
                    <div className="alert alert-info" style={{ marginTop: "0.6rem", marginBottom: 0 }}>
                      <strong>Sidekick Hint:</strong> {helpAnswer.answer}
                    </div>
                  )}
                </div>

                <div className="muted" style={{ fontWeight: 600 }}>
                  Teach the Sidekick — how is this step?
                </div>
                <input
                  className="input"
                  style={{ marginTop: "0.4rem" }}
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional feedback note (e.g., prefer 10-min coding exercises)"
                />
                <div className="feedback-row">
                  {FEEDBACK_OPTIONS.map((opt) => (
                    <button
                      key={opt.rating}
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: "0.35rem 0.7rem", fontSize: "0.82rem" }}
                      disabled={busy}
                      onClick={() => {
                        onSubmitFeedback(opt.rating, comment, step.step_number);
                        setComment("");
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
