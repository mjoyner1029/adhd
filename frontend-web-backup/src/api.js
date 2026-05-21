const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json();
}

export const api = {
  // Tasks
  createTask: (task) =>
    request('/task', { method: 'POST', body: JSON.stringify({ task }) }),

  // Steps
  getCurrentStep: () => request('/current-step'),
  completeStep: () => request('/complete-step', { method: 'POST' }),
  skipStep: () => request('/skip-step', { method: 'POST' }),

  // Stats
  getStats: () => request('/stats'),

  // Nudge
  getNudge: () => request('/nudge'),

  // Chat
  sendChat: (message) =>
    request('/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  getChatHistory: () => request('/chat-history'),
};
