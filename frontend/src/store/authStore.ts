// src/store/authStore.ts
import { create } from 'zustand';

interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string;
  department?: string;
  position?: string;
  roles: string[];
  permissions: string[];
  storage_used: number;
  storage_quota: number;
  storage_used_percent: number;
  formatted_storage_used: string;
  formatted_storage_quota: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
  hasRole: (role: string) => boolean;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('ged_token'),
  isAuthenticated: !!localStorage.getItem('ged_token'),

  setAuth: (user, token) => {
    localStorage.setItem('ged_token', token);
    set({ user, token, isAuthenticated: true });
  },

  setUser: (user) => set({ user }),

  logout: () => {
    localStorage.removeItem('ged_token');
    set({ user: null, token: null, isAuthenticated: false });
  },

  hasRole: (role) => get().user?.roles?.includes(role) ?? false,
  hasPermission: (perm) => get().user?.permissions?.includes(perm) ?? false,
}));
