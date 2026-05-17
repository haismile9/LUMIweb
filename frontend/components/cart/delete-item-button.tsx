'use client';

import type { CartItem } from '@/store/cart-store';
import { Button } from '../ui/button';
import { useCartStore } from '@/store/cart-store';
import { useRemoveCartItem } from '@/hooks/use-cart-query';
import { toast } from 'sonner';

export function DeleteItemButton({ item }: { item: CartItem }) {
  const cartId = useCartStore((state) => state.cartId);
  const { mutateAsync: removeCartItem } = useRemoveCartItem();

  const handleRemove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cartId) return;

    try {
      const result = await removeCartItem({ cartId, itemId: item.id });
      if (result?.data) {
        toast.success('Item removed from cart');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to remove item');
    }
  };

  return (
    <form className="-mr-1 -mb-1 opacity-70" onSubmit={handleRemove}>
      <Button type="submit" size="sm" variant="ghost" aria-label="Remove item" className="px-2 text-sm">
        Remove
      </Button>
    </form>
  );
}

