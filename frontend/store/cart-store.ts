import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: string;
  productId: string;
  variantId: string | null;
  title: string;
  variantTitle?: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  handle: string;
}

export interface CartState {
  cartId: string | null;
  sessionId: string | null;
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  
  // Actions
  setCart: (cart: { cartId: string; sessionId: string | null; items: CartItem[] }) => void;
  addToCart: (item: CartItem) => void;
  updateCartItemQuantity: (payload: { variantId: string; quantity: number }) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
}

const calculateTotals = (items: CartItem[]) => {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { totalItems, totalPrice };
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cartId: null,
      sessionId: null,
      items: [],
      totalItems: 0,
      totalPrice: 0,

      setCart: (cart) => {
        const { totalItems, totalPrice } = calculateTotals(cart.items);
        set({
          cartId: cart.cartId,
          sessionId: cart.sessionId,
          items: cart.items,
          totalItems,
          totalPrice,
        });
      },

      addToCart: (item) => {
        const currentItems = get().items;
        const existingItem = currentItems.find(
          (i) => i.variantId === item.variantId
        );

        let newItems;
        if (existingItem) {
          newItems = currentItems.map((i) =>
            i.variantId === item.variantId
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          );
        } else {
          newItems = [...currentItems, item];
        }

        const { totalItems, totalPrice } = calculateTotals(newItems);
        set({ items: newItems, totalItems, totalPrice });
      },

      updateCartItemQuantity: ({ variantId, quantity }) => {
        const currentItems = get().items;
        const item = currentItems.find((i) => i.variantId === variantId);
        
        if (item) {
          const newItems = currentItems.map((i) =>
            i.variantId === variantId ? { ...i, quantity } : i
          );
          const { totalItems, totalPrice } = calculateTotals(newItems);
          set({ items: newItems, totalItems, totalPrice });
        }
      },

      removeFromCart: (itemId) => {
        const newItems = get().items.filter((i) => i.id !== itemId);
        const { totalItems, totalPrice } = calculateTotals(newItems);
        set({ items: newItems, totalItems, totalPrice });
      },

      clearCart: () => {
        set({ cartId: null, sessionId: null, items: [], totalItems: 0, totalPrice: 0 });
      },
    }),
    {
      name: 'lumi-cart-storage', // key in localStorage
      partialize: (state) => ({
        cartId: state.cartId,
        sessionId: state.sessionId,
        items: state.items,
        totalItems: state.totalItems,
        totalPrice: state.totalPrice,
      }), // persist entire cart state
    }
  )
);
