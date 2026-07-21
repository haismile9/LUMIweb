import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export type CartWithItems = Prisma.CartGetPayload<{
  include: {
    items: {
      include: {
        product: {
          include: {
            images: {
              take: 1;
              orderBy: { position: 'asc' };
            };
          };
        };
        variant: true;
      };
    };
  };
}>;

export type FormattedCart = Omit<CartWithItems, 'items'> & {
  totalItems: number;
  totalPrice: number;
  items: (CartWithItems['items'][number] & { price: number })[];
};

@Injectable()
export class CartMapper {
  formatCart(dbCart: CartWithItems | null): FormattedCart | null {
    if (!dbCart) return null;
    
    const totalItems = dbCart.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
    const totalPrice = dbCart.items.reduce((sum: number, item: any) => sum + (Number(item.price) * item.quantity), 0);

    const formatted = {
      ...dbCart,
      totalItems,
      totalPrice: Number(totalPrice.toFixed(2)),
      items: dbCart.items.map((item: any) => ({
        ...item,
        price: Number(item.price),
      })),
    } as FormattedCart;
    
    // Typecast dbCart as any to preserve custom properties dynamically attached like 'user'
    if ((dbCart as any).user) {
      (formatted as any).user = (dbCart as any).user;
    }
    
    return formatted;
  }
}
