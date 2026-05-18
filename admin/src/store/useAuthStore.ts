import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthUser } from '../types/auth';

interface AuthStoreState {
  user: AuthUser | null;
  setCredentials: (payload: { user: AuthUser }) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set) => ({
      user: null,
      setCredentials: (payload) => set({ user: payload.user }),
      logout: () => set({ user: null }),
    }),
    {
      name: 'lumi-auth-storage', // Key in localStorage
    }
  )
);
