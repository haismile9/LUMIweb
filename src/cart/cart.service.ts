import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto, UpdateCartItemDto, MergeCartDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  private readonly CART_PREFIX = 'cart';
  private readonly CART_TTL = 24 * 60 * 60; // 1 ngày
  // Consider reducing TTL to keep Redis cache fresher
  // Reduced to 24 hours to mitigate long-lived stale cache
  // (can be tuned further)
  // NOTE: existing keys may still live until they expire
  // or are explicitly invalidated via `invalidateRedisKeys`.
  
  private readonly UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  constructor(
    private readonly prisma: PrismaService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  /**
   * Lấy hoặc tạo giỏ hàng
   */
  async getOrCreateCart(userId?: string, sessionId?: string, cartId?: string) {
    let cart: any = null;

    // 1. Tìm giỏ hàng hiện có
    if (cartId) {
      cart = await this.getCartByIdentifier('cartId', cartId);
    } else if (userId) {
      cart = await this.getCartByIdentifier('userId', userId);
    } else if (sessionId) {
      cart = await this.getCartByIdentifier('sessionId', sessionId);
    }

    // 2. Kiểm tra quyền truy cập (nếu giỏ hàng thuộc về user khác)
    if (cart && cart.userId && userId && cart.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    }
    // If cart belongs to a user but the request is unauthenticated, do not return it.
    if (cart && cart.userId && !userId) {
      // Guest request hit a user-owned cartId (usually stale localStorage after logout).
      // Recover by creating a fresh guest cart tied to the current session instead of forbidding.
      const originalCartId = cart.id;
      cart = await this.createCart({ sessionId });
      return { success: true, data: cart, newCartId: cart.id, replacedCartId: originalCartId };
    }

    // If the cart has been converted (already checked out), do not return it to guests or create items on it.
    // Instead, create a fresh cart for the calling session/user to avoid "cart already paid" errors.
    if (cart && cart.status === 'CONVERTED') {
      const originalCartId = cart.id;
      // If the cart belonged to the same authenticated user, create a new cart for them.
      if (userId && cart.userId === userId) {
        cart = await this.createCart({ userId });
        return { success: true, data: cart, newCartId: cart.id, replacedCartId: originalCartId };
      }

      // For guest carts (no userId), create a new cart tied to the sessionId (if provided),
      // otherwise create a generic new cart and return it.
      if (!cart.userId) {
        if (sessionId && cart.sessionId === sessionId) {
          await this.prisma.cart.update({
            where: { id: cart.id },
            data: { sessionId: null },
          });
        }
        cart = await this.createCart({ userId: undefined, sessionId });
        return { success: true, data: cart, newCartId: cart.id, replacedCartId: originalCartId };
      }

      // If the cart belongs to another user, keep the original forbidden behaviour above.
    }

    // 3. Nếu chưa có, tạo mới
    if (!cart) {
      cart = await this.createCart({ userId, sessionId });
    }

    return { success: true, data: cart };
  }

  /**
   * Thêm sản phẩm vào giỏ hàng
   */
  async addCartItem(cartId: string, dto: AddToCartDto, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Giỏ hàng không hợp lệ');
    const { productId, variantId, quantity } = dto;

    let cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    
    // Nếu không tìm thấy cart trong DB (ví dụ đã bị xóa sau khi đặt hàng)
    if (!cart) {
      console.warn(`[Cart] Cart ${cartId} not found. Attempting to recover/create a new one.`);
      const recoverResponse = await this.getOrCreateCart(userId, sessionId);
      cart = recoverResponse.data;
      
      if (!cart) throw new NotFoundException('Không thể tạo hoặc khôi phục giỏ hàng');
      console.log(`[Cart] Recovered to new cart: ${cart.id}`);
    }

    // If the cart has been converted, attempt to create/recover a fresh cart
    let replacedCartId: string | undefined = undefined;
    if (cart?.status === 'CONVERTED') {
      console.warn(`[Cart] Cart ${cart.id} is CONVERTED. Creating a fresh cart for operation.`);
      const recoverResponse = await this.getOrCreateCart(userId, sessionId, cartId);
      const newCart = recoverResponse?.data;
      if (!newCart) {
        throw new BadRequestException('Giỏ hàng đã được thanh toán');
      }
      replacedCartId = cart.id;
      cart = newCart;
      console.log(`[Cart] Replaced converted cart ${replacedCartId} with new cart ${cart!.id}`);
    }

    // Guest request against a user-owned cart should also recover to a fresh guest cart.
    if (cart?.userId && !userId) {
      const originalCartId = cart.id;
      cart = await this.createCart({ sessionId });
      replacedCartId = originalCartId;
      console.log(`[Cart] Recovered guest cart from user cart ${originalCartId} -> ${cart!.id}`);
    }

    if (cart?.userId && userId && cart.userId !== userId) throw new ForbiddenException('Forbidden');
    if (cart?.userId && !userId) throw new ForbiddenException('Forbidden');
    if (!cart?.userId && cart?.sessionId && (!sessionId || cart.sessionId !== sessionId)) {
      throw new ForbiddenException('Forbidden');
    }

    const effectiveCartId = cart!.id;

    // Use a transaction to read variant, existing item and write atomically to reduce race windows.
    try {
      await this.prisma.$transaction(async (tx) => {
        const variantTx = await tx.productVariant.findUnique({ where: { id: variantId } });
        if (!variantTx || variantTx.productId !== productId) {
          throw new BadRequestException('Sản phẩm hoặc biến thể không hợp lệ');
        }

        const existingItemTx = await tx.cartItem.findFirst({ where: { cartId: effectiveCartId, variantId } });

        if (existingItemTx) {
          const newQty = existingItemTx.quantity + quantity;
          if (variantTx.inventoryQuantity < newQty) {
            throw new BadRequestException(`Sản phẩm ${variantTx.title} không đủ tồn kho. Còn lại: ${variantTx.inventoryQuantity}`);
          }
          await tx.cartItem.update({ where: { id: existingItemTx.id }, data: { quantity: newQty } });
        } else {
          if (variantTx.inventoryQuantity < quantity) {
            throw new BadRequestException(`Không đủ tồn kho. Còn lại: ${variantTx.inventoryQuantity}`);
          }
          await tx.cartItem.create({
            data: {
              cartId: effectiveCartId,
              productId,
              variantId,
              quantity,
              price: variantTx.price,
            },
          });
        }

        await tx.cart.update({ where: { id: effectiveCartId }, data: { updatedAt: new Date() } });
      });
    } catch (err) {
      // Re-throw Nest exceptions, wrap others
      if (err instanceof BadRequestException) throw err;
      throw err;
    }

    const updatedCart = await this.prisma.cart.findUnique({ where: { id: effectiveCartId }, include: this.getCartInclude() });
    const formattedCart = await this.syncToRedis(updatedCart);
    return { success: true, data: formattedCart, newCartId: formattedCart?.id, replacedCartId };
  }

  /**
   * Cập nhật số lượng item
   */
  async updateCartItem(cartId: string, itemId: string, dto: UpdateCartItemDto, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Giỏ hàng không tồn tại');
    const { quantity } = dto;

    let cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    
    if (!cart) {
      console.warn(`[Cart] Cart ${cartId} not found in update. Recovering...`);
      const recoverResponse = await this.getOrCreateCart(userId, sessionId);
      cart = recoverResponse.data;
      if (!cart) throw new NotFoundException('Giỏ hàng không tồn tại');
    }

    if (cart?.status === 'CONVERTED') throw new BadRequestException('Giỏ hàng đã được thanh toán');

    if (cart && cart.userId && userId && cart.userId !== userId) throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    if (cart?.userId && !userId) throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    if (!cart?.userId && cart?.sessionId && (!sessionId || cart.sessionId !== sessionId)) {
      throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    }

    const effectiveCartId = cart.id;

    if (quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      const item = await this.prisma.cartItem.findUnique({
        where: { id: itemId },
        include: { variant: true },
      });
      if (!item) throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ');

      if (item.variant.inventoryQuantity < quantity) {
        throw new BadRequestException('Không đủ tồn kho');
      }

      await this.prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    const updatedCart = await this.prisma.cart.findUnique({
      where: { id: effectiveCartId },
      include: this.getCartInclude(),
    });

    const formattedCart = await this.syncToRedis(updatedCart);
    return { success: true, data: formattedCart };
  }

  /**
   * Xóa toàn bộ giỏ hàng
   */
  async clearCart(cartId: string, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Giỏ hàng không tồn tại');

    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) {
      // Nếu là ghost cart trong Redis, xóa tất cả các khóa liên quan trong Redis
      try {
        await this.invalidateRedisKeys({ id: cartId, sessionId: cartId });
      } catch (err) {
        console.warn('[Cart] Failed to invalidate ghost cart redis keys', err instanceof Error ? err.message : String(err));
      }
      return { success: true };
    }
    
    if (cart.status === 'CONVERTED') throw new BadRequestException('Giỏ hàng đã được thanh toán');
    if (cart.userId && userId && cart.userId !== userId) throw new ForbiddenException('Forbidden');
    if (cart.userId && !userId) throw new ForbiddenException('Forbidden');
    if (!cart.userId && cart.sessionId && (!sessionId || cart.sessionId !== sessionId)) {
      throw new ForbiddenException('Forbidden');
    }

    await this.prisma.cartItem.deleteMany({ where: { cartId } });
    
    const updatedCart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: this.getCartInclude(),
    });

    await this.syncToRedis(updatedCart);
    return { success: true };
  }

  /**
   * Xóa item khỏi giỏ
   */
  async removeCartItem(cartId: string, itemId: string, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Giỏ hàng không tồn tại');
    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) throw new NotFoundException('Giỏ hàng không tồn tại');
    if (cart.status === 'CONVERTED') throw new BadRequestException('Giỏ hàng đã được thanh toán');
    if (cart.userId && userId && cart.userId !== userId) throw new ForbiddenException('Forbidden');
    if (cart.userId && !userId) throw new ForbiddenException('Forbidden');
    if (!cart.userId && cart.sessionId && (!sessionId || cart.sessionId !== sessionId)) {
      throw new ForbiddenException('Forbidden');
    }

    await this.prisma.cartItem.delete({ where: { id: itemId } });

    const updatedCart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: this.getCartInclude(),
    });

    const formattedCart = await this.syncToRedis(updatedCart);
    return { success: true, data: formattedCart };
  }

  /**
   * Gộp giỏ hàng (Guest -> User)
   */
  async mergeCarts(userId: string, dto: MergeCartDto) {
    const { sessionCartId } = dto;
    // Perform merge in a single transaction to avoid partial merges on error.
    const result = await this.prisma.$transaction(async (tx) => {
      // Re-read session cart inside transaction
      const sessionCartTx = await tx.cart.findFirst({
        where: { OR: [{ id: sessionCartId }, { sessionId: sessionCartId }] },
        include: { items: true },
      });

      if (!sessionCartTx) {
        return { success: true, message: 'No session cart found to merge' };
      }

      if (sessionCartTx.userId === userId) {
        return { success: true, message: 'Cart already belongs to the user' };
      }

      if (sessionCartTx.userId && sessionCartTx.userId !== userId) {
        throw new ForbiddenException('Không thể gộp giỏ hàng của người dùng khác');
      }

      let userCartTx = await tx.cart.findFirst({ where: { userId } });
      if (!userCartTx) {
        userCartTx = await tx.cart.create({ data: { userId } });
      }

      const items = sessionCartTx.items || [];
      const variantIds = items.map((i) => i.variantId).filter(Boolean);

      const variants = variantIds.length > 0
        ? await tx.productVariant.findMany({ where: { id: { in: variantIds } } })
        : [];
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      const existingItems = variantIds.length > 0
        ? await tx.cartItem.findMany({ where: { cartId: userCartTx.id, variantId: { in: variantIds } } })
        : [];
      const existingMap = new Map(existingItems.map((ei) => [ei.variantId, ei]));

      for (const item of items) {
        const variant = variantMap.get(item.variantId as string);
        const existing = existingMap.get(item.variantId as string);

        if (existing) {
          const newQty = existing.quantity + item.quantity;
          if (variant && variant.inventoryQuantity < newQty) {
            throw new BadRequestException(`Sản phẩm ${variant.title} không đủ tồn kho để gộp. Còn lại: ${variant.inventoryQuantity}`);
          }
          await tx.cartItem.update({ where: { id: existing.id }, data: { quantity: newQty } });
          // remove session item
          await tx.cartItem.delete({ where: { id: item.id } });
        } else {
          if (variant && variant.inventoryQuantity < item.quantity) {
            throw new BadRequestException(`Sản phẩm ${variant.title} không đủ tồn kho để gộp. Còn lại: ${variant.inventoryQuantity}`);
          }
          // move session item to user cart by changing cartId
          await tx.cartItem.update({ where: { id: item.id }, data: { cartId: userCartTx.id } });
        }
      }

      // delete the session cart record
      await tx.cart.delete({ where: { id: sessionCartTx.id } });

      return { success: true, mergedCartId: userCartTx.id, sessionCartId: sessionCartTx.id, sessionCartSessionId: sessionCartTx.sessionId };
    });

    // If the transaction returned an early message, forward it
    if (result && (result as any).message) return result as any;

    // Invalidate redis keys for the old session cart and refresh merged cart in redis
    const { mergedCartId, sessionCartId: oldSessionId, sessionCartSessionId } = result as any;
    try {
      await this.invalidateRedisKeys({ id: oldSessionId, sessionId: sessionCartSessionId });
    } catch (err) {
      console.warn('[Cart] Error invalidating redis during merge', err instanceof Error ? err.message : String(err));
    }

    const mergedCart = await this.prisma.cart.findUnique({ where: { id: mergedCartId }, include: this.getCartInclude() });
    const formattedCart = await this.syncToRedis(mergedCart);
    return { success: true, data: formattedCart };
  }

  /**
   * Invalidate Redis cache for a cart
   */
  async invalidateCartCache(cartId: string, userId?: string, sessionId?: string) {
    await this.invalidateRedisKeys({ id: cartId, userId, sessionId });
  }

  // --- Helpers ---

  private async getCartByIdentifier(type: 'cartId' | 'userId' | 'sessionId', value: string) {
    const redisKey = `${this.CART_PREFIX}:${type}:${value}`;
    
    const cached = await this.redis.get(redisKey);
    if (cached) return JSON.parse(cached);

    if (type === 'cartId' && !this.UUID_REGEX.test(value)) {
      return null;
    }

    const where = type === 'cartId' ? { id: value } : { [type]: value };
    const dbCart = await this.prisma.cart.findFirst({
      where,
      include: this.getCartInclude(),
    });

    if (dbCart) {
      return this.syncToRedis(dbCart);
    }
    return null;
  }

  private async createCart(data: { userId?: string; sessionId?: string }) {
    const dbCart = await this.prisma.cart.create({
      data,
      include: this.getCartInclude(),
    });
    return this.syncToRedis(dbCart);
  }

  private async syncToRedis(dbCart: any) {
    const formatted = this.formatCart(dbCart);
    const keys = [`${this.CART_PREFIX}:cartId:${dbCart.id}`];
    
    if (dbCart.userId) keys.push(`${this.CART_PREFIX}:userId:${dbCart.userId}`);
    if (dbCart.sessionId) keys.push(`${this.CART_PREFIX}:sessionId:${dbCart.sessionId}`);

    for (const key of keys) {
      await this.redis.setex(key, this.CART_TTL, JSON.stringify(formatted));
    }
    return formatted;
  }

  private async invalidateRedisKeys(dbCartOrIds: { id?: string; userId?: string; sessionId?: string } | null) {
    if (!dbCartOrIds) return;
    const keys: string[] = [];
    if (dbCartOrIds.id) keys.push(`${this.CART_PREFIX}:cartId:${dbCartOrIds.id}`);
    if (dbCartOrIds.userId) keys.push(`${this.CART_PREFIX}:userId:${dbCartOrIds.userId}`);
    if (dbCartOrIds.sessionId) keys.push(`${this.CART_PREFIX}:sessionId:${dbCartOrIds.sessionId}`);
    if (keys.length === 0) return;
    for (const key of keys) {
      try {
        await this.redis.del(key);
      } catch (err) {
        console.warn('[Cart] Failed to invalidate redis key', key, err instanceof Error ? err.message : String(err));
      }
    }
  }

  private formatCart(dbCart: any) {
    if (!dbCart) return null;
    
    const totalItems = dbCart.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
    const totalPrice = dbCart.items.reduce((sum: number, item: any) => sum + (Number(item.price) * item.quantity), 0);

    return {
      ...dbCart,
      totalItems,
      totalPrice: Number(totalPrice.toFixed(2)),
      items: dbCart.items.map((item: any) => ({
        ...item,
        price: Number(item.price),
      })),
    };
  }

  private getCartInclude(): any {
    return {
      items: {
        include: {
          product: {
            include: {
              images: {
                take: 1,
                orderBy: { position: 'asc' },
              },
            },
          },
          variant: true,
        },
      },
    };
  }
}
