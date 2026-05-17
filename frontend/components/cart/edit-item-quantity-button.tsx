'use client';

import { Minus, Plus } from 'lucide-react';
import clsx from 'clsx';
import type { CartItem } from '@/store/cart-store';
import { useCartStore } from '@/store/cart-store';
import { useUpdateCartItem, useRemoveCartItem } from '@/hooks/use-cart-query';
import { toast } from 'sonner';

function SubmitButton({ type }: { type: 'plus' | 'minus' }) {
  return (
    <button
      type="submit"
      aria-label={type === 'plus' ? 'Increase item quantity' : 'Reduce item quantity'}
      className={clsx(
        'ease flex h-full min-w-[36px] max-w-[36px] flex-none items-center justify-center rounded-full p-2 transition-all duration-200 hover:border-neutral-800 hover:opacity-80',
        {
          'ml-auto': type === 'minus',
        }
      )}
    >
      {type === 'plus' ? <Plus className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
    </button>
  );
}

export function EditItemQuantityButton({ item, type }: { item: CartItem; type: 'plus' | 'minus' }) {
  const cartId = useCartStore((state) => state.cartId);
  const { mutateAsync: updateCartItem } = useUpdateCartItem();
  const { mutateAsync: removeCartItem } = useRemoveCartItem();
  const nextQuantity = type === 'plus' ? item.quantity + 1 : item.quantity - 1;

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cartId) return;

    try {
      if (nextQuantity === 0) {
        // Remove item if quantity becomes 0
        await removeCartItem({ cartId, itemId: item.id });
      } else {
        // Update quantity
        await updateCartItem({ cartId, itemId: item.id, quantity: nextQuantity });
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update cart');
    }
  };

  return (
    <form onSubmit={handleUpdate}>
      <SubmitButton type={type} />
    </form>
  );
}

