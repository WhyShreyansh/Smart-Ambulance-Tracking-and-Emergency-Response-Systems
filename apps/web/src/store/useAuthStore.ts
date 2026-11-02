import { create } from 'zustand';
import { UserRole, UserSummary } from '@ambulane/shared';
import { api } from '../lib/api';
import { getSocket, disconnectSocket } from '../lib/socket';

interface AuthState {
  user: UserSummary | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  demoLogin: (role: UserRole) => Promise<boolean>;
  logout: () => void;
  initAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  error: null,

  initAuth: async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('ambulane_token');
    const storedUser = localStorage.getItem('ambulane_user');

    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        set({ user: parsedUser, token, isLoading: false });
        getSocket(token);

        // Verify with server in background
        api
          .get('/auth/me')
          .then((res) => {
            set({ user: res.data });
            localStorage.setItem('ambulane_user', JSON.stringify(res.data));
          })
          .catch(() => {
            get().logout();
          });
      } catch (e) {
        get().logout();
      }
    } else {
      set({ isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user, token } = res.data;

      localStorage.setItem('ambulane_token', token);
      localStorage.setItem('ambulane_user', JSON.stringify(user));

      set({ user, token, isLoading: false });
      getSocket(token);
      return true;
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Invalid credentials.';
      set({ error: msg, isLoading: false });
      return false;
    }
  },

  demoLogin: async (role: UserRole) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/auth/demo-login', { role });
      const { user, token } = res.data;

      localStorage.setItem('ambulane_token', token);
      localStorage.setItem('ambulane_user', JSON.stringify(user));

      set({ user, token, isLoading: false });
      getSocket(token);
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Demo login failed.', isLoading: false });
      return false;
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ambulane_token');
      localStorage.removeItem('ambulane_user');
    }
    disconnectSocket();
    set({ user: null, token: null, isLoading: false, error: null });
  },

  clearError: () => set({ error: null })
}));
