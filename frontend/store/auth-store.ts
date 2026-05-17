import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi, apiFetch } from '@/lib/api-client';
import { transformCartResponse, storeCartId } from '@/lib/cart-utils';
import { useCartStore } from './cart-store';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  emailVerified?: boolean;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  
  // Actions
  setCredentials: (user: User) => void;
  logout: () => void;
  clearError: () => void;
  
  // Async actions
  loginUser: (credentials: { email: string; password: string }) => Promise<any>;
  loginWithGoogleUser: (params: { idToken: string }) => Promise<any>;
  fetchCurrentUser: () => Promise<User | null>;
  updateProfile: (profile: { name: string; phone?: string }) => Promise<User | null>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      loading: false,
      error: null,

      setCredentials: (user) => {
        set({ user, isAuthenticated: true, error: null });
      },

      logout: () => {
        set({ user: null, isAuthenticated: false, error: null });
      },

      clearError: () => {
        set({ error: null });
      },

      loginUser: async ({ email, password }) => {
        set({ loading: true, error: null });
        try {
          const sessionCartId =
            (typeof window !== 'undefined' &&
              (localStorage.getItem('lumi_cart_id') || localStorage.getItem('cartId'))) ||
            null;

          const data: any = await authApi.login(email, password, { sessionCartId });

          if (data?.mergedCartId && typeof window !== 'undefined') {
            localStorage.setItem('lumi_cart_id', data.mergedCartId);

            // Fetch merged cart and set into Cart Store immediately
            try {
              const response = await apiFetch(`/cart?cartId=${encodeURIComponent(data.mergedCartId)}`);
              if (response.ok) {
                const result = await response.json();
                if (result?.success && result?.data) {
                  const cartData = transformCartResponse(result.data);
                  useCartStore.getState().setCart(cartData);
                  storeCartId(cartData.cartId);
                }
              }
            } catch (e) {
              console.warn('Failed to fetch merged cart after login', e);
            }
          }

          set({ user: data.user, isAuthenticated: true, loading: false, error: null });
          return data;
        } catch (error: any) {
          const errMsg = error.message || 'Network error';
          set({ loading: false, error: errMsg, isAuthenticated: false });
          throw new Error(errMsg);
        }
      },

      loginWithGoogleUser: async ({ idToken }) => {
        set({ loading: true, error: null });
        try {
          const sessionCartId =
            (typeof window !== 'undefined' &&
              (localStorage.getItem('lumi_cart_id') || localStorage.getItem('cartId'))) ||
            null;

          const data: any = await authApi.loginWithGoogle(idToken, { sessionCartId });

          if (data?.mergedCartId && typeof window !== 'undefined') {
            localStorage.setItem('lumi_cart_id', data.mergedCartId);

            // Fetch merged cart and set into Cart Store immediately
            try {
              const response = await apiFetch(`/cart?cartId=${encodeURIComponent(data.mergedCartId)}`);
              if (response.ok) {
                const result = await response.json();
                if (result?.success && result?.data) {
                  const cartData = transformCartResponse(result.data);
                  useCartStore.getState().setCart(cartData);
                  storeCartId(cartData.cartId);
                }
              }
            } catch (e) {
              console.warn('Failed to fetch merged cart after google login', e);
            }
          }

          set({ user: data.user, isAuthenticated: true, loading: false, error: null });
          return data;
        } catch (error: any) {
          const errMsg = error.message || 'Google login failed';
          set({ loading: false, error: errMsg, isAuthenticated: false });
          throw new Error(errMsg);
        }
      },

      fetchCurrentUser: async () => {
        set({ loading: true });
        try {
          const data: any = await authApi.getMe();
          const user = data?.data || data;
          set({ user, isAuthenticated: true, loading: false, error: null });
          return user;
        } catch (error: any) {
          const errMsg = error.message || 'Network error';
          set({ loading: false, error: errMsg, isAuthenticated: false, user: null });
          return null;
        }
      },

      updateProfile: async ({ name, phone }) => {
        set({ loading: true, error: null });
        try {
          const data: any = await authApi.updateProfile({ name, phone });
          const user = data?.user || data;
          set({ user, loading: false, error: null });
          return user;
        } catch (error: any) {
          const errMsg = error.message || 'Network error';
          set({ loading: false, error: errMsg });
          throw new Error(errMsg);
        }
      },
    }),
    {
      name: 'lumi-auth-storage', // key in localStorage
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }), // only persist user and authentication status
    }
  )
);
