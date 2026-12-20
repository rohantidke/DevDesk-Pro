import axios from 'axios';

const TOKEN_STORAGE_KEY = 'devdesk_auth_token';

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

export const tokenStorage = {
  get: () => {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      }
    } catch {
      // Ignore storage errors (e.g., private mode restrictions)
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      const hadToken = Boolean(tokenStorage.get());
      tokenStorage.clear();
      if (hadToken) {
        try {
          window.sessionStorage.setItem('devdesk_session_expired', '1');
        } catch {
          // Ignore storage restrictions
        }
      }
      window.dispatchEvent(new CustomEvent('devdesk:unauthorized'));
    }

    return Promise.reject(error);
  },
);

export default api;
