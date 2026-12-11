import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import MemorySidebar from "../components/MemorySidebar";

const QUICK_PROMPTS = [
  "Help me learn React step by step",
  "How should I prepare for my placement interview?",
  "Build a 15-minute study plan for Python",
];
const NEG_TAGS = ["too long", "wrong", "not my level", "too basic"];
const DEMO_SCRIPT = [
  "Session 1: create goal \"Learn Python\" -> answer clarifying questions -> give feedback like too long / too theoretical.",
  "Repeat feedback across a few sessions (or use Goals page to create Sessions 2-4).",
  "Session 5: create goal \"Learn React Hooks\" -> questions should be skipped and plan should adapt (shorter, hands-on).",
];

function extractQuestionOptions(text = "") {
  return text
    .split("\n")
    .map((l) => l.replace(/^[\-\*\d\.\)\s]+/, "").trim())
    .filter((l) => l.endsWith("?") && l.length > 8 && l.length < 120)
    .slice(0, 4);
}

export default function ChatbotPage({ userId, userName }) {
  const [messages, setMessages] = useState([]);
  const [memory, setMemory] = useState(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState({}); // idx -> true
  const [feedbackTag, setFeedbackTag] = useState({});
  const [feedbackText, setFeedbackText] = useState({});
  const [feedbackSaved, setFeedbackSaved] = useState({});
  const [savingFeedback, setSavingFeedback] = useState({});
  const [openBadge, setOpenBadge] = useState({});

  const loadChat = async () => {
    try {
      const [history, mem] = await Promise.all([
        api.getChatHistory(userId),
        api.getMemory(userId),
      ]);
      setMessages(history);
      setMemory(mem);
    } catch (err) {
      setError(err.message || "Could not load AI Chatbot.");
    }
  };

  useEffect(() => { loadChat(); }, [userId]);

  const handleSend = async (e, overrideText) => {
    e?.preventDefault?.();
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    setMessages((prev) => [...prev, { role: "user", content: text, memory_applied: [] }]);
    setInput("");
    try {
      const reply = await api.sendChatMessage(text, userId);
      setMessages((prev) => [...prev, reply]);
      const mem = await api.getMemory(userId);
      setMemory(mem);
    } catch (err) {
      setError(err.message || "Failed to get AI Chatbot response.");
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    setError("");
    try {
      await api.clearChatHistory(userId);
      setMessages([]);
      setFeedbackOpen({});
      setFeedbackSaved({});
    } catch (err) {
      setError(err.message || "Could not clear chat.");
    }
  };

  const sendFeedback = async (idx, rating, comment = "") => {
    const msg = messages[idx];
    setSavingFeedback((p) => ({ ...p, [idx]: true }));
    setError("");
    try {
      const updated = await api.submitGeneralFeedback(rating, comment, (msg?.content || "").slice(0, 100), userId);
      setMemory(updated);
      setFeedbackSaved((p) => ({ ...p, [idx]: rating }));
      setFeedbackOpen((p) => ({ ...p, [idx]: false }));
    } catch (err) {
      setError(err.message || "Could not save feedback.");
    } finally {
      setSavingFeedback((p) => ({ ...p, [idx]: false }));
    }
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const clarifyingOptions = lastAssistant ? extractQuestionOptions(lastAssistant.content) : [];

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-badge"><span className="hero-dot" />Current Session • Memory Active</div>
          <h1 style={{ margin: "0 0 0.3rem", fontSize: "1.7rem" }}>Hello, {userName || "Explorer"}</h1>
          <p style={{ margin: "0 0 0.9rem", opacity: 0.9, maxWidth: "640px" }}>
            Chat with your Sidekick. It asks before assuming, guides you step by step, and learns from your feedback.
          </p>
          <button type="button" className="btn" style={{ background: "#ffffff", color: "#312e81" }} onClick={handleClear}>
            Clear Chat
          </button>
        </div>
        <img src="/sidekick-hero.jpg" alt="FocusFlow AI Sidekick" className="hero-visual" style={{ width: "210px" }} />
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="workspace-layout">
        <section className="card" style={{ marginBottom: 0 }}>
          <div className="chat-window">
            {messages.length === 0 ? (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <strong>Sidekick:</strong> Hi {userName || "there"}! Tell me what you want help with. If your request is vague, I’ll ask a quick clarifying question before assuming.
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`chat-bubble ${msg.role}`}>
                  <div style={{ display:"flex", justifyContent:"space-between", gap:".5rem", alignItems:"center", marginBottom: ".2rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, opacity: 0.75 }}>
                      {msg.role === "user" ? userName || "You" : "FocusFlow Sidekick"}
                    </div>
                    {msg.role === "assistant" && msg.memory_applied?.length > 0 && (
                      <button
                        type="button"
                        className="badge-adapted"
                        style={{ cursor: "pointer" }}
                        onClick={() => setOpenBadge((p) => ({ ...p, [idx]: !p[idx] }))}
                        title="Click to see which rule was used"
                      >
                        Adapted from your feedback
                      </button>
                    )}
                  </div>
                  <div>{msg.content}</div>

                  {msg.role === "assistant" && msg.memory_applied?.length > 0 && (
                    <div className="chip-list" style={{ marginTop: "0.55rem" }}>
                      {msg.memory_applied.map((m, i) => (
                        <span key={i} className="chip chip-accent">Memory: {m}</span>
                      ))}
                    </div>
                  )}
                  {msg.role === "assistant" && openBadge[idx] && msg.memory_applied?.length > 0 && (
                    <div className="alert alert-info" style={{ marginTop: ".55rem", marginBottom: 0, padding: ".55rem .75rem" }}>
                      <strong>Rule used:</strong> {msg.memory_applied.join(" • ")}
                    </div>
                  )}

                  {msg.role === "assistant" && (
                    <div className="chat-meta">
                      <span className="muted" style={{ fontSize: ".78rem" }}>Was this helpful?</span>
                      <button type="button" className="btn btn-secondary" style={{ padding: ".2rem .55rem", fontSize: ".78rem" }} onClick={() => sendFeedback(idx, "worked")} disabled={!!savingFeedback[idx]}>
                        Helpful
                      </button>
                      <button type="button" className="btn btn-secondary" style={{ padding: ".2rem .55rem", fontSize: ".78rem" }} onClick={() => setFeedbackOpen((p) => ({ ...p, [idx]: !p[idx] }))}>
                        Needs change
                      </button>
                      {feedbackSaved[idx] && <span className="muted" style={{ fontSize: ".76rem" }}>Feedback saved ({feedbackSaved[idx]})</span>}
                    </div>
                  )}

                  {msg.role === "assistant" && feedbackOpen[idx] && (
                    <div style={{ marginTop: ".6rem", padding: ".75rem", borderRadius: 10, border: "1px solid var(--border)", background: "rgba(0,0,0,0.08)" }}>
                      <div className="muted" style={{ fontSize: ".8rem", marginBottom: ".45rem" }}>What was off? (saved to memory)</div>
                      <div className="chip-list" style={{ marginBottom: ".6rem" }}>
                        {NEG_TAGS.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            className={`option-chip ${feedbackTag[idx] === tag ? "selected" : ""}`}
                            onClick={() => setFeedbackTag((p) => ({ ...p, [idx]: tag }))}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                      <input
                        className="input"
                        placeholder="Optional: tell the Sidekick what to do differently..."
                        value={feedbackText[idx] || ""}
                        onChange={(e) => setFeedbackText((p) => ({ ...p, [idx]: e.target.value }))}
                        style={{ marginBottom: ".6rem" }}
                      />
                      <div style={{ display:"flex", gap:".5rem", flexWrap:"wrap" }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: ".45rem .8rem", fontSize: ".84rem" }}
                          disabled={savingFeedback[idx] || (!feedbackTag[idx] && !(feedbackText[idx] || "").trim())}
                          onClick={() => sendFeedback(idx, feedbackTag[idx] || "needs_examples", feedbackText[idx] || "")}
                        >
                          {savingFeedback[idx] ? "Saving..." : "Save feedback"}
                        </button>
                        <button type="button" className="btn btn-secondary" style={{ padding: ".45rem .8rem", fontSize: ".84rem" }} onClick={() => setFeedbackOpen((p) => ({ ...p, [idx]: false }))}>Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {clarifyingOptions.length > 0 && (
            <div style={{ marginBottom: ".75rem" }}>
              <div className="muted" style={{ fontSize: ".8rem", marginBottom: ".35rem" }}>Clarifying options (tap to send):</div>
              <div className="chip-list">
                {clarifyingOptions.map((q) => (
                  <button key={q} type="button" className="option-chip" onClick={() => handleSend(null, q)} disabled={sending}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="chip-list" style={{ marginBottom: "0.75rem" }}>
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="btn btn-secondary"
                style={{ padding: "0.3rem 0.7rem", fontSize: "0.82rem" }}
                onClick={() => setInput(q)}
              >
                {q}
              </button>
            ))}
          </div>
          {error && (
            <button type="button" className="btn btn-secondary" style={{ marginBottom: ".75rem" }} onClick={() => handleSend(null, messages.filter(m=>m.role==="user").slice(-1)[0]?.content || input)}>
              Retry last message
            </button>
          )}

          <form onSubmit={handleSend} style={{ display: "flex", gap: "0.6rem" }}>
            <input
              className="input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message your AI Sidekick..."
            />
            <button className="btn btn-primary" type="submit" disabled={sending || !input.trim()}>
              {sending ? "Thinking..." : "Send"}
            </button>
          </form>
        </section>

        <MemorySidebar memory={memory} />
      </div>
    </div>
  );
}
