import { useMutation, useQueryClient } from '@tanstack/react-query';
import backendAPI from '@/lib/api/backend-api';
import { useCartStore } from '@/store/cart-store';
import { transformCartResponse, getOrCreateSessionId, storeCartId } from '@/lib/cart-utils';

export function useAddCartItem() {
  const setCart = useCartStore((state) => state.setCart);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      cartId,
      productId,
      variantId,
      quantity,
    }: {
      cartId: string | null;
      productId: string;
      variantId?: string | null;
      quantity: number;
    }) => {
      let activeCartId = cartId;
      
      if (!activeCartId) {
        const sessionId = getOrCreateSessionId();
        const cartResponse = await backendAPI.createCart(sessionId);
        if (cartResponse?.data?.id) {
          activeCartId = cartResponse.data.id;
          storeCartId(activeCartId as string);
        } else {
          throw new Error('Không thể tạo giỏ hàng mới');
        }
      }

      const response = await backendAPI.addToCart(activeCartId as string, {
        productId,
        variantId: variantId || undefined,
        quantity,
      });
      return response;
    },
    onSuccess: (result) => {
      if (result?.success && result?.data) {
        const cartData = transformCartResponse(result.data);
        setCart(cartData);
        queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
    },
  });
}

export function useUpdateCartItem() {
  const setCart = useCartStore((state) => state.setCart);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      cartId,
      itemId,
      quantity,
    }: {
      cartId: string;
      itemId: string;
      quantity: number;
    }) => {
      const response = await backendAPI.updateCartItem(cartId, itemId, quantity);
      return response;
    },
    onSuccess: (result) => {
      if (result?.success && result?.data) {
        const cartData = transformCartResponse(result.data);
        setCart(cartData);
        queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
    },
  });
}

export function useRemoveCartItem() {
  const setCart = useCartStore((state) => state.setCart);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cartId, itemId }: { cartId: string; itemId: string }) => {
      const response = await backendAPI.removeFromCart(cartId, itemId);
      return response;
    },
    onSuccess: (result) => {
      if (result?.success && result?.data) {
        const cartData = transformCartResponse(result.data);
        setCart(cartData);
        queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
    },
  });
}
