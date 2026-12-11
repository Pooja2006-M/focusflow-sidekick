import React from "react";

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: "🏠" },
  { id: "session", label: "Current Session", icon: "💬" },
  { id: "goals", label: "Goals", icon: "🎯" },
  { id: "tools", label: "Focus Tools", icon: "⏱" },
  { id: "memory", label: "Memory", icon: "🧠" },
  { id: "feedback", label: "Feedback History", icon: "📝" },
  { id: "compare", label: "Session Comparison", icon: "📊" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

export default function Navbar({ activePage, onNavigate, user, onLogout }) {
  return (
    <aside className="sidebar" aria-label="Sidebar navigation">
      <div>
        <div className="sidebar-brand">
          <span className="brand-badge">FF</span>
          <span>FocusFlow Sidekick</span>
        </div>

        <nav className="sidebar-nav">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`sidebar-btn ${activePage === tab.id ? "active" : ""}`}
              onClick={() => onNavigate(tab.id)}
            >
              <span aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {user && (
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#fff" }}>
              {user.name}
            </div>
            <div style={{ fontSize: "0.78rem", color: "#94a3b8", wordBreak: "break-all" }}>
              {user.email}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: "100%", fontSize: "0.86rem" }}
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      )}
    </aside>
  );
}
