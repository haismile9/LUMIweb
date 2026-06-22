import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthUser } from '../types/auth';

interface AuthStoreState {
  user: AuthUser | null;
  accessToken: string | null;
  setCredentials: (payload: { user: AuthUser; accessToken?: string }) => void;
  setAccessToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      setCredentials: (payload) => set((state) => ({ 
        user: payload.user,
        accessToken: payload.accessToken !== undefined ? payload.accessToken : state.accessToken
      })),
      setAccessToken: (token) => set({ accessToken: token }),
      logout: () => set({ user: null, accessToken: null }),
    }),
    {
      name: 'lumi-auth-storage', // Key in localStorage
      partialize: (state) => ({ user: state.user }), // Only persist user, NOT accessToken
    }
  )
);
