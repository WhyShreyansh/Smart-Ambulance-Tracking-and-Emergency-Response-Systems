import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Helper to get active auth token scoped by route/role or session
export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;

  const isDriverRoute = window.location.pathname.startsWith('/driver');
  const isUserRoute = window.location.pathname.startsWith('/user');

  if (isDriverRoute) {
    return (
      sessionStorage.getItem('ambulane_driver_token') ||
      localStorage.getItem('ambulane_driver_token') ||
      sessionStorage.getItem('ambulane_token') ||
      localStorage.getItem('ambulane_token')
    );
  }

  if (isUserRoute) {
    return (
      sessionStorage.getItem('ambulane_user_token') ||
      localStorage.getItem('ambulane_user_token') ||
      sessionStorage.getItem('ambulane_token') ||
      localStorage.getItem('ambulane_token')
    );
  }

  return (
    sessionStorage.getItem('ambulane_token') ||
    localStorage.getItem('ambulane_token') ||
    sessionStorage.getItem('ambulane_driver_token') ||
    localStorage.getItem('ambulane_driver_token') ||
    sessionStorage.getItem('ambulane_user_token') ||
    localStorage.getItem('ambulane_user_token')
  );
}

// Intercept requests to attach JWT token
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercept responses for auth expiration handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const isAuthRoute = window.location.pathname.startsWith('/login') || window.location.pathname.startsWith('/register');
      if (!isAuthRoute) {
        localStorage.removeItem('ambulane_token');
        localStorage.removeItem('ambulane_user');
      }
    }
    return Promise.reject(error);
  }
);
