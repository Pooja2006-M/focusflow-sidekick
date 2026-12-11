const DEFAULT_USER = "demo_user";

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === "object" && data?.detail) ||
      (typeof data === "string" && data) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  userId: DEFAULT_USER,

  register: (name, email, password) =>
    request("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email, password) =>
    request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),

  listSessions: (userId = DEFAULT_USER) =>
    request(`/api/sessions?user_id=${encodeURIComponent(userId)}`),

  startSession: (goal, userId = DEFAULT_USER) =>
    request("/api/sessions/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, goal }),
    }),

  submitClarifications: (sessionId, answers, userId = DEFAULT_USER) =>
    request("/api/sessions/clarify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, session_id: sessionId, answers }),
    }),

  completeStep: (sessionId, stepNumber, userId = DEFAULT_USER) =>
    request("/api/sessions/complete-step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, session_id: sessionId, step_number: stepNumber }),
    }),

  askStepHelp: (sessionId, stepNumber, question, userId = DEFAULT_USER) =>
    request("/api/sessions/ask-step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        session_id: sessionId,
        step_number: stepNumber,
        question,
      }),
    }),

  submitFeedback: (sessionId, rating, comment = "", stepNumber = null, userId = DEFAULT_USER) =>
    request("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        session_id: sessionId,
        step_number: stepNumber,
        rating,
        comment,
      }),
    }),

  submitGeneralFeedback: (rating, comment = "", context = "", userId = DEFAULT_USER) =>
    request("/api/feedback/general", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, rating, comment, context }),
    }),

  getMemory: (userId = DEFAULT_USER) =>
    request(`/api/memory?user_id=${encodeURIComponent(userId)}`),

  resetMemory: (userId = DEFAULT_USER) =>
    request(`/api/memory?user_id=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),

  updatePreference: (key, value, userId = DEFAULT_USER) =>
    request("/api/memory/preference", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, key, value }),
    }),

  deletePreference: (key, userId = DEFAULT_USER) =>
    request(`/api/memory/preference?user_id=${encodeURIComponent(userId)}&key=${encodeURIComponent(key)}`, {
      method: "DELETE",
    }),

  deleteRule: (rule, userId = DEFAULT_USER) =>
    request(`/api/memory/rule?user_id=${encodeURIComponent(userId)}&rule=${encodeURIComponent(rule)}`, {
      method: "DELETE",
    }),

  getComparison: (userId = DEFAULT_USER) =>
    request(`/api/memory/comparison?user_id=${encodeURIComponent(userId)}`),

  getChatHistory: (userId = DEFAULT_USER) =>
    request(`/api/chat?user_id=${encodeURIComponent(userId)}`),

  sendChatMessage: (message, userId = DEFAULT_USER) =>
    request("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, message }),
    }),

  clearChatHistory: (userId = DEFAULT_USER) =>
    request(`/api/chat?user_id=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),
};
