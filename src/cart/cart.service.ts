import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto, UpdateCartItemDto, MergeCartDto } from './dto/cart.dto';
import { CartRepository } from './repositories/cart.repository';
import { CartCacheService } from './services/cart-cache.service';
import { CartMapper, CartWithItems, FormattedCart } from './mappers/cart.mapper';

type InventoryPolicy = 'DENY' | 'CONTINUE';

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  private readonly UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cartRepository: CartRepository,
    private readonly cartCacheService: CartCacheService,
    private readonly cartMapper: CartMapper,
  ) {}

  private assertCartAccess(cart: { userId: string | null; sessionId: string | null }, userId?: string, sessionId?: string) {
    if (cart.userId && userId && cart.userId !== userId) throw new ForbiddenException('Forbidden');
    if (cart.userId && !userId) throw new ForbiddenException('Forbidden');
    if (!cart.userId && cart.sessionId && (!sessionId || cart.sessionId !== sessionId)) {
      throw new ForbiddenException('Forbidden');
    }
  }

  private async handleCartRecovery<T extends { id: string, status: string, userId: string | null, sessionId: string | null }>(
    cart: T | null, 
    userId?: string, 
    sessionId?: string
  ): Promise<{ cart: T | CartWithItems | FormattedCart | null, replacedCartId?: string }> {
    if (!cart) return { cart: null };
    
    let currentCart: T | CartWithItems | FormattedCart = cart;
    let replacedCartId: string | undefined = undefined;

    if (currentCart.status === 'CONVERTED') {
      this.logger.warn(`[Cart] Cart ${currentCart.id} is CONVERTED. Creating a fresh cart for operation.`);
      const originalCartId = currentCart.id;
      
      if (userId && currentCart.userId === userId) {
        currentCart = await this.createCart({ userId });
        replacedCartId = originalCartId;
      } else if (!currentCart.userId) {
        if (sessionId && currentCart.sessionId === sessionId) {
          await this.cartRepository.clearSessionId(currentCart.id);
        }
        currentCart = await this.createCart({ userId: undefined, sessionId });
        replacedCartId = originalCartId;
      }
    }

    if (
      (currentCart.userId && !userId) || 
      (!currentCart.userId && currentCart.sessionId && sessionId && currentCart.sessionId !== sessionId)
    ) {
      const originalCartId = currentCart.id;
      let sessionCart = sessionId ? await this.getCartByIdentifier('sessionId', sessionId) : null;
      if (!sessionCart) {
        sessionCart = await this.createCart({ sessionId });
      }
      currentCart = sessionCart;
      replacedCartId = originalCartId;
      this.logger.debug(`[Cart] Recovered guest cart from ${originalCartId} -> ${currentCart.id}`);
    }

    return { cart: currentCart, replacedCartId };
  }

  async getOrCreateCart(userId?: string, sessionId?: string, cartId?: string) {
    let cart: FormattedCart | CartWithItems | null = null;

    if (cartId) {
      cart = await this.getCartByIdentifier('cartId', cartId);
    } else if (userId) {
      cart = await this.getCartByIdentifier('userId', userId);
    } else if (sessionId) {
      cart = await this.getCartByIdentifier('sessionId', sessionId);
    }

    if (cart) {
      const recovery = await this.handleCartRecovery(cart, userId, sessionId);
      if (recovery.replacedCartId) {
        return { success: true, data: recovery.cart, newCartId: recovery.cart?.id, replacedCartId: recovery.replacedCartId };
      }
      cart = recovery.cart;
    }

    if (!cart) {
      cart = await this.createCart({ userId, sessionId });
    }

    return { success: true, data: cart };
  }

  async getCart(cartId: string, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) {
      throw new NotFoundException('Invalid cart');
    }

    const cart = await this.cartRepository.findByIdWithUser(cartId);

    if (!cart) {
      return { success: true, data: null };
    }

    this.assertCartAccess(cart, userId, sessionId);
    const formatted = this.cartMapper.formatCart(cart as any);

    return { success: true, data: formatted };
  }

  async addCartItem(cartId: string, dto: AddToCartDto, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Invalid cart');
    const { productId, variantId, quantity } = dto;

    let cart = await this.cartRepository.findById(cartId);
    
    if (!cart) {
      this.logger.warn(`[Cart] Cart ${cartId} not found. Attempting to recover/create a new one.`);
      const recoverResponse = await this.getOrCreateCart(userId, sessionId);
      cart = recoverResponse.data as CartWithItems | null;
      if (!cart) throw new NotFoundException('Unable to create or recover cart');
      this.logger.debug(`[Cart] Recovered to new cart: ${cart.id}`);
    }

    const recovery = await this.handleCartRecovery(cart, userId, sessionId);
    cart = recovery.cart as CartWithItems;
    const replacedCartId = recovery.replacedCartId;

    if (!cart) throw new NotFoundException('Cart not found');
    this.assertCartAccess(cart, userId, sessionId);

    const effectiveCartId = cart.id;

    try {
      await this.prisma.$transaction(async (tx) => {
        const freshCart = await tx.cart.findUnique({ where: { id: effectiveCartId } });
        if (freshCart?.status === 'CONVERTED') {
          throw new BadRequestException('Cart has already been checked out');
        }

        const variantTx = await this.cartRepository.getVariant(variantId, tx);
        if (!variantTx || variantTx.productId !== productId) {
          throw new BadRequestException('Invalid product or variant');
        }

        const existingItemTx = await this.cartRepository.getCartItem(effectiveCartId, variantId, tx);

        if (existingItemTx) {
          const newQty = existingItemTx.quantity + quantity;
          if (this.isStockExceeded(variantTx.inventoryPolicy as InventoryPolicy, variantTx.inventoryQuantity, newQty)) {
            throw new BadRequestException(`Product ${variantTx.title} has insufficient stock. Remaining: ${variantTx.inventoryQuantity}`);
          }
          await this.cartRepository.updateCartItemQuantity(existingItemTx.id, newQty, tx);
        } else {
          if (this.isStockExceeded(variantTx.inventoryPolicy as InventoryPolicy, variantTx.inventoryQuantity, quantity)) {
            throw new BadRequestException(`Insufficient stock. Remaining: ${variantTx.inventoryQuantity}`);
          }
          await this.cartRepository.createCartItem({
            cartId: effectiveCartId,
            productId,
            variantId,
            quantity,
            price: variantTx.price,
          }, tx);
        }

        await this.cartRepository.updateUpdatedAt(effectiveCartId, tx);
      });
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw err;
    }

    const updatedCart = await this.cartRepository.findById(effectiveCartId);
    const formattedCart = await this.syncCartToCache(updatedCart);
    return { success: true, data: formattedCart, newCartId: formattedCart?.id, replacedCartId };
  }

  async updateCartItem(cartId: string, itemId: string, dto: UpdateCartItemDto, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Cart not found');
    const { quantity } = dto;

    let cart = await this.cartRepository.findById(cartId);
    
    if (!cart) {
      this.logger.warn(`[Cart] Cart ${cartId} not found in updateCartItem. Recovering to a fresh cart.`);
      const recoverResponse = await this.getOrCreateCart(userId, sessionId);
      cart = recoverResponse.data as CartWithItems | null;
      if (!cart) throw new NotFoundException('Cart not found');
    }

    const recovery = await this.handleCartRecovery(cart, userId, sessionId);
    cart = recovery.cart as CartWithItems;

    if (!cart) throw new NotFoundException('Cart not found');
    this.assertCartAccess(cart, userId, sessionId);

    const effectiveCartId = cart.id;

    await this.prisma.$transaction(async (tx) => {
      const freshCart = await tx.cart.findUnique({ where: { id: effectiveCartId } });
      if (freshCart?.status === 'CONVERTED') {
        throw new BadRequestException('Cart has already been checked out');
      }

      if (quantity === 0) {
        const deleted = await this.cartRepository.deleteCartItem(itemId, effectiveCartId, tx);
        if (deleted.count !== 1) throw new NotFoundException('Product not found in cart');
        await this.cartRepository.updateUpdatedAt(effectiveCartId, tx);
      } else {
        const item = await this.cartRepository.getCartItemById(itemId, effectiveCartId, tx);
        if (!item) throw new NotFoundException('Product not found in cart');

        if (this.isStockExceeded(item.variant.inventoryPolicy as InventoryPolicy, item.variant.inventoryQuantity, quantity)) {
          throw new BadRequestException('Insufficient stock');
        }

        const updated = await this.cartRepository.updateManyCartItemsQuantity(itemId, effectiveCartId, quantity, tx);
        if (updated.count !== 1) throw new NotFoundException('Product not found in cart');
        await this.cartRepository.updateUpdatedAt(effectiveCartId, tx);
      }
    });

    const updatedCart = await this.cartRepository.findById(effectiveCartId);
    const formattedCart = await this.syncCartToCache(updatedCart);
    return { success: true, data: formattedCart };
  }

  async clearCart(cartId: string, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Cart not found');

    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) {
      await this.cartCacheService.invalidateKeys({ id: cartId });
      return { success: true };
    }
    
    this.assertCartAccess(cart, userId, sessionId);

    await this.prisma.$transaction(async (tx) => {
      const freshCart = await tx.cart.findUnique({ where: { id: cartId } });
      if (freshCart?.status === 'CONVERTED') {
        throw new BadRequestException('Cart has already been checked out');
      }

      await this.cartRepository.clearCartItems(cartId, tx);
      await this.cartRepository.updateUpdatedAt(cartId, tx);
    });
    
    const updatedCart = await this.cartRepository.findById(cartId);
    await this.syncCartToCache(updatedCart);
    return { success: true };
  }

  async removeCartItem(cartId: string, itemId: string, userId?: string, sessionId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Cart not found');
    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    
    if (!cart) {
      return { success: true, data: null };
    }
    
    this.assertCartAccess(cart, userId, sessionId);

    await this.prisma.$transaction(async (tx) => {
      const freshCart = await tx.cart.findUnique({ where: { id: cartId } });
      if (freshCart?.status === 'CONVERTED') {
        throw new BadRequestException('Cart has already been checked out');
      }

      const deleted = await this.cartRepository.deleteCartItem(itemId, cartId, tx);
      if (deleted.count !== 1) throw new NotFoundException('Product not found in cart');
      await this.cartRepository.updateUpdatedAt(cartId, tx);
    });

    const updatedCart = await this.cartRepository.findById(cartId);
    const formattedCart = await this.syncCartToCache(updatedCart);
    return { success: true, data: formattedCart };
  }

  async mergeCarts(userId: string, dto: MergeCartDto) {
    const { sessionCartId } = dto;
    
    const result = await this.prisma.$transaction(async (tx) => {
      const sessionCartTx = await this.cartRepository.findFirst(
        { OR: [{ id: sessionCartId }, { sessionId: sessionCartId }] },
        tx
      );

      if (!sessionCartTx) {
        return { success: true, message: 'No session cart found to merge' };
      }

      if (sessionCartTx.userId === userId) {
        return { success: true, message: 'Cart already belongs to the user' };
      }

      if (sessionCartTx.userId && sessionCartTx.userId !== userId) {
        throw new ForbiddenException('Cannot merge a cart owned by another user');
      }

      let userCartTx = await this.cartRepository.findFirstOrderByUpdatedAtDesc({ userId }, tx);
      if (!userCartTx) {
        userCartTx = await this.cartRepository.create({ userId }, tx);
      }

      const items = sessionCartTx.items || [];
      const variantIds = items.map((i) => i.variantId).filter(Boolean);

      const variants = variantIds.length > 0
        ? await this.cartRepository.getVariants(variantIds, tx)
        : [];
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      const existingItems = variantIds.length > 0
        ? await this.cartRepository.getCartItemsByVariantIds(userCartTx.id, variantIds, tx)
        : [];
      const existingMap = new Map(existingItems.map((ei) => [ei.variantId, ei]));

      const itemsToDelete: string[] = [];
      const itemsToMove: string[] = [];
      const updatePromises: Promise<any>[] = [];

      for (const item of items) {
        const variant = variantMap.get(item.variantId as string);
        const existing = existingMap.get(item.variantId as string);

        if (existing) {
          const newQty = existing.quantity + item.quantity;
          if (variant && this.isStockExceeded(variant.inventoryPolicy as InventoryPolicy, variant.inventoryQuantity, newQty)) {
            throw new BadRequestException(`Product ${variant.title} has insufficient stock to merge. Remaining: ${variant.inventoryQuantity}`);
          }
          updatePromises.push(this.cartRepository.updateCartItemQuantity(existing.id, newQty, tx));
          itemsToDelete.push(item.id);
        } else {
          if (variant && this.isStockExceeded(variant.inventoryPolicy as InventoryPolicy, variant.inventoryQuantity, item.quantity)) {
            throw new BadRequestException(`Product ${variant.title} has insufficient stock to merge. Remaining: ${variant.inventoryQuantity}`);
          }
          itemsToMove.push(item.id);
        }
      }

      if (itemsToDelete.length > 0) {
        await this.cartRepository.deleteManyCartItems(itemsToDelete, tx);
      }
      
      if (itemsToMove.length > 0) {
        await this.cartRepository.moveCartItems(itemsToMove, userCartTx.id, tx);
      }

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
      }

      await this.cartRepository.deleteCart(sessionCartTx.id, tx);
      await this.cartRepository.updateUpdatedAt(userCartTx.id, tx);

      return { success: true, mergedCartId: userCartTx.id, sessionCartId: sessionCartTx.id, sessionCartSessionId: sessionCartTx.sessionId };
    });

    if (result && (result as any).message) return result as any;

    const { mergedCartId, sessionCartId: oldSessionId, sessionCartSessionId } = result as any;
    
    await this.cartCacheService.invalidateKeys({ id: oldSessionId, sessionId: sessionCartSessionId });

    const mergedCart = await this.cartRepository.findById(mergedCartId);
    const formattedCart = await this.syncCartToCache(mergedCart);
    return { success: true, data: formattedCart };
  }

  async invalidateCartCache(cartId: string, userId?: string, sessionId?: string) {
    await this.cartCacheService.invalidateKeys({ id: cartId, userId, sessionId });
  }

  private async getCartByIdentifier(type: 'cartId' | 'userId' | 'sessionId', value: string): Promise<FormattedCart | null> {
    if (type === 'cartId' && !this.UUID_REGEX.test(value)) {
      return null;
    }

    const redisKey = this.cartCacheService.getRedisKey(type, value);
    const cached = await this.cartCacheService.getCartFromCache(redisKey);
    if (cached) return cached;

    const dbCart = type === 'cartId' 
      ? await this.cartRepository.findById(value)
      : type === 'userId' 
        ? await this.cartRepository.findByUserId(value)
        : await this.cartRepository.findBySessionId(value);

    if (dbCart) {
      return this.syncCartToCache(dbCart);
    }
    return null;
  }

  private async createCart(data: { userId?: string; sessionId?: string }): Promise<FormattedCart> {
    const dbCart = await this.cartRepository.create(data);
    const formatted = await this.syncCartToCache(dbCart);
    if (!formatted) {
      return this.cartMapper.formatCart(dbCart) as FormattedCart;
    }
    return formatted;
  }

  private async syncCartToCache(dbCart: CartWithItems | null): Promise<FormattedCart | null> {
    if (!dbCart) return null;
    const formatted = this.cartMapper.formatCart(dbCart);
    if (!formatted) return formatted;
    
    return this.cartCacheService.syncToCache(formatted, {
      id: dbCart.id,
      userId: dbCart.userId,
      sessionId: dbCart.sessionId
    });
  }

  private isStockExceeded(inventoryPolicy: InventoryPolicy, inventoryQuantity: number, requestedQuantity: number) {
    return inventoryPolicy === 'DENY' && inventoryQuantity < requestedQuantity;
  }
}
