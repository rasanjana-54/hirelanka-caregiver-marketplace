const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'hl_auth_token';

export const clearAdminSession = () => localStorage.removeItem(TOKEN_KEY);

export const adminApi = async (path, options = {}) => {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Request failed (${response.status})`);
  }
  return payload;
};

export const loginAdmin = async (email, password) => {
  const response = await adminApi('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (response.user?.user_type !== 'admin' || !response.token) {
    throw new Error('Administrator access is required.');
  }
  localStorage.setItem(TOKEN_KEY, response.token);
  return response.user;
};
