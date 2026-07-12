import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CartWithItems } from '../mappers/cart.mapper';

@Injectable()
export class CartRepository {
  constructor(private readonly prisma: PrismaService) {}

  getCartInclude() {
    return {
      items: {
        include: {
          product: {
            include: {
              images: {
                take: 1,
                orderBy: { position: 'asc' } as Prisma.ProductImageOrderByWithRelationInput,
              },
            },
          },
          variant: true,
        },
      },
    } satisfies Prisma.CartInclude;
  }

  async findById(cartId: string, tx?: Prisma.TransactionClient): Promise<CartWithItems | null> {
    const client = tx || this.prisma;
    return client.cart.findUnique({
      where: { id: cartId },
      include: this.getCartInclude(),
    }) as Promise<CartWithItems | null>;
  }
  
  async findByIdWithUser(cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cart.findUnique({
      where: { id: cartId },
      include: {
        user: {
          select: {
            email: true,
            phone: true,
          },
        },
        ...this.getCartInclude(),
      },
    });
  }

  async findByUserId(userId: string, tx?: Prisma.TransactionClient): Promise<CartWithItems | null> {
    const client = tx || this.prisma;
    return client.cart.findFirst({
      where: { userId },
      include: this.getCartInclude(),
    }) as Promise<CartWithItems | null>;
  }

  async findBySessionId(sessionId: string, tx?: Prisma.TransactionClient): Promise<CartWithItems | null> {
    const client = tx || this.prisma;
    return client.cart.findFirst({
      where: { sessionId },
      include: this.getCartInclude(),
    }) as Promise<CartWithItems | null>;
  }

  async findFirst(where: Prisma.CartWhereInput, tx?: Prisma.TransactionClient): Promise<CartWithItems | null> {
    const client = tx || this.prisma;
    return client.cart.findFirst({
      where,
      include: this.getCartInclude(),
    }) as Promise<CartWithItems | null>;
  }
  
  async findFirstOrderByUpdatedAtDesc(where: Prisma.CartWhereInput, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cart.findFirst({
      where,
      orderBy: { updatedAt: 'desc' },
    });
  }

  async create(data: { userId?: string; sessionId?: string }, tx?: Prisma.TransactionClient): Promise<CartWithItems> {
    const client = tx || this.prisma;
    return client.cart.create({
      data,
      include: this.getCartInclude(),
    }) as Promise<CartWithItems>;
  }
  
  async createBasic(data: { userId?: string; sessionId?: string }, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cart.create({
      data
    });
  }

  async updateUpdatedAt(cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });
  }
  
  async clearSessionId(cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cart.update({
      where: { id: cartId },
      data: { sessionId: null },
    });
  }

  async deleteCart(cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cart.delete({
      where: { id: cartId },
    });
  }
  
  async getVariant(variantId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.productVariant.findUnique({
      where: { id: variantId },
    });
  }
  
  async getVariants(variantIds: string[], tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.productVariant.findMany({
      where: { id: { in: variantIds } }
    });
  }

  async getCartItem(cartId: string, variantId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.findFirst({
      where: { cartId, variantId },
    });
  }
  
  async getCartItemById(itemId: string, cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.findFirst({
      where: { id: itemId, cartId },
      include: { variant: true },
    });
  }
  
  async getCartItemsByVariantIds(cartId: string, variantIds: string[], tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.findMany({
      where: { cartId, variantId: { in: variantIds } }
    });
  }

  async createCartItem(data: { cartId: string; productId: string; variantId: string; quantity: number; price: Prisma.Decimal | number }, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.create({ data });
  }

  async updateCartItemQuantity(itemId: string, quantity: number, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
  }
  
  async updateManyCartItemsQuantity(itemId: string, cartId: string, quantity: number, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.updateMany({
      where: { id: itemId, cartId },
      data: { quantity },
    });
  }
  
  async moveCartItems(itemIds: string[], targetCartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.updateMany({
      where: { id: { in: itemIds } },
      data: { cartId: targetCartId },
    });
  }

  async deleteCartItem(itemId: string, cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.deleteMany({
      where: { id: itemId, cartId },
    });
  }

  async deleteManyCartItems(itemIds: string[], tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.deleteMany({
      where: { id: { in: itemIds } },
    });
  }

  async clearCartItems(cartId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.cartItem.deleteMany({
      where: { cartId },
    });
  }
}
