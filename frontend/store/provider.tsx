'use client';

import { useEffect } from 'react';
import { useAuthStore } from './auth-store';
import { useCartStore } from './cart-store';
import { getOrCreateSessionId, getStoredCartId, storeCartId, transformCartResponse } from '@/lib/cart-utils';
import { apiFetch } from '@/lib/api-client';

import QueryProvider from '@/providers/query-provider';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);
  const setCart = useCartStore((state) => state.setCart);

  useEffect(() => {
    // Fetch user on app load if authenticated but no user details
    if (isAuthenticated && !user) {
      fetchCurrentUser();
    }

    // Initialize cart from backend
    const initCart = async () => {
      try {
        const cartId = getStoredCartId();
        const sessionId = getOrCreateSessionId();
        
        const params = new URLSearchParams();
        if (cartId) params.append('cartId', cartId);
        else if (sessionId) params.append('sessionId', sessionId);

        const response = await apiFetch(`/cart?${params}`);
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            const cartData = transformCartResponse(result.data);
            setCart(cartData);
            storeCartId(cartData.cartId);
          }
        } else if (response.status === 403 || response.status === 404) {
          // Stale cartId (often after logout) should fall back to a fresh guest cart.
          try {
            localStorage.removeItem('lumi_cart_id');
            localStorage.removeItem('cartId');
          } catch {
            // ignore
          }

          const freshResponse = await apiFetch(`/cart?sessionId=${encodeURIComponent(sessionId)}`);
          if (freshResponse.ok) {
            const result = await freshResponse.json();
            if (result.success && result.data) {
              const cartData = transformCartResponse(result.data);
              setCart(cartData);
              storeCartId(cartData.cartId);
            }
          }
        }
      } catch (error) {
        console.error('Failed to initialize cart:', error);
      }
    };

    initCart();
  }, [isAuthenticated, user, fetchCurrentUser, setCart]);

  return (
    <QueryProvider>
      {children}
    </QueryProvider>
  );
}
