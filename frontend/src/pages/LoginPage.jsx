import React, { useState } from "react";
import { api } from "../api/client";

export default function LoginPage({ onLoginSuccess, onBackHome }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const user = isRegister
        ? await api.register(name.trim(), email.trim(), password)
        : await api.login(email.trim(), password);
      onLoginSuccess(user);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "1.25rem",
      }}
    >
      <div className="card" style={{ width: "100%", maxWidth: "430px", marginBottom: 0 }}>
        <div className="brand" style={{ marginBottom: "0.75rem" }}>
          <span className="brand-badge">FF</span>
          <span>FocusFlow Sidekick</span>
        </div>

        <h1 style={{ fontSize: "1.45rem", margin: "0 0 0.25rem" }}>
          {isRegister ? "Create Your Account" : "Welcome Back"}
        </h1>
        <p className="muted" style={{ marginTop: 0, marginBottom: "1.2rem" }}>
          {isRegister
            ? "Sign up so your Sidekick remembers your goals and feedback."
            : "Sign in to continue with your personal Long-Term Memory."}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                className="input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Pooja M"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., pooja@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 4 characters"
            />
          </div>

          <button
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "0.25rem" }}
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegister
              ? "Create Account & Continue"
              : "Sign In"}
          </button>
        </form>

        <div style={{ marginTop: "1rem", textAlign: "center" }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: "100%" }}
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
          >
            {isRegister
              ? "Already have an account? Sign In"
              : "New here? Create an Account"}
          </button>
          {onBackHome && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: "100%", marginTop: "0.5rem" }}
              onClick={onBackHome}
            >
              ← Back to Home Page
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
