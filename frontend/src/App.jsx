import React, { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import LandingHomePage from "./pages/LandingHomePage";
import LoginPage from "./pages/LoginPage";
import ChatbotPage from "./pages/ChatbotPage";
import SidekickWorkspace from "./pages/SidekickWorkspace";
import FocusToolsPage from "./pages/FocusToolsPage";
import MemoryInsightsPage from "./pages/MemoryInsightsPage";
import SessionComparisonPage from "./pages/SessionComparisonPage";
import DashboardPage from "./pages/DashboardPage";
import FeedbackHistoryPage from "./pages/FeedbackHistoryPage";
import SettingsPage from "./pages/SettingsPage";

const STORAGE_KEY = "focusflow_user";
const THEME_KEY = "focusflow_theme";
const ACCENT_KEY = "focusflow_accent";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authView, setAuthView] = useState("home");
  const [activePage, setActivePage] = useState("dashboard");
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || "dark");
  const [accent, setAccent] = useState(() => localStorage.getItem(ACCENT_KEY) || "#4f46e5");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--primary", accent);
    // derive a simple hover color by darkening via hex fallback
    document.documentElement.style.setProperty("--primary-hover", accent);
    localStorage.setItem(ACCENT_KEY, accent);
  }, [accent]);

  const handleLoginSuccess = (loggedInUser) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    setActivePage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setAuthView("home");
  };

  if (!user) {
    if (authView === "login") {
      return (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onBackHome={() => setAuthView("home")}
        />
      );
    }
    return <LandingHomePage onGoToLogin={() => setAuthView("login")} />;
  }

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardPage userId={user.user_id} userName={user.name} onNavigate={setActivePage} />;
      case "session":
        return <ChatbotPage userId={user.user_id} userName={user.name} />;
      case "goals":
        return <SidekickWorkspace userId={user.user_id} userName={user.name} />;
      case "tools":
        return <FocusToolsPage userId={user.user_id} />;
      case "memory":
        return <MemoryInsightsPage userId={user.user_id} />;
      case "feedback":
        return <FeedbackHistoryPage userId={user.user_id} />;
      case "compare":
        return <SessionComparisonPage userId={user.user_id} />;
      case "settings":
        return (
          <SettingsPage
            theme={theme}
            setTheme={setTheme}
            accent={accent}
            setAccent={setAccent}
            userId={user.user_id}
            onCleared={() => setActivePage("dashboard")}
          />
        );
      default:
        return <DashboardPage userId={user.user_id} userName={user.name} onNavigate={setActivePage} />;
    }
  };

  return (
    <div className="dashboard-shell">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={handleLogout}
        theme={theme}
      />
      <main className="content-area">{renderPage()}</main>
    </div>
  );
}
