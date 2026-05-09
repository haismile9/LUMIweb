import prisma from '../config/db.js';
import getRedisClient from '../config/redis.js';

const CART_PREFIX = 'cart';
const CART_TTL = 7 * 24 * 60 * 60; // 7 days in seconds

class CartService {
  /**
   * Normalize identifier to use as Redis key and DB lookup
   */
  normalizeIdentifier(identifier) {
    if (!identifier) {
      throw new Error("Cart identifier is required");
    }

    if (typeof identifier === "string") {
      return { type: 'cartId', value: identifier };
    }
    if (identifier.cartId) {
      return { type: 'cartId', value: identifier.cartId };
    }
    if (identifier.userId) {
      return { type: 'userId', value: identifier.userId };
    }
    if (identifier.sessionId) {
      return { type: 'sessionId', value: identifier.sessionId };
    }
    throw new Error("Cart identifier must include userId, sessionId, or cartId");
  }

  getCartKey(identifier) {
    const { type, value } = this.normalizeIdentifier(identifier);
    return `${CART_PREFIX}:${type}:${value}`;
  }

  /**
   * Helper to format DB cart to match what frontend expects
   */
  formatCartForRedis(dbCart) {
    if (!dbCart) return null;
    
    // Ensure totalItems and totalPrice are calculated
    const totalItems = dbCart.items.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = dbCart.items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

    return {
      id: dbCart.id,
      sessionId: dbCart.sessionId,
      userId: dbCart.userId,
      items: dbCart.items.map(item => ({
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        price: parseFloat(item.price),
        product: item.product,
        variant: item.variant,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
      totalItems,
      totalPrice: parseFloat(totalPrice.toFixed(2)),
      createdAt: dbCart.createdAt,
      updatedAt: dbCart.updatedAt,
    };
  }

  /**
   * GET Cart: Redis -> Fallback DB -> Warmup Redis
   */
  async getCart(identifier) {
    try {
      const redis = await getRedisClient();
      const cartKey = this.getCartKey(identifier);

      // 1. Read from Redis (Read-through)
      const cachedCart = await redis.get(cartKey);
      if (cachedCart) {
        return JSON.parse(cachedCart);
      }

      // 2. DB Fallback
      const { type, value } = this.normalizeIdentifier(identifier);
      let whereClause = {};
      if (type === 'cartId') whereClause = { id: value };
      else if (type === 'userId') whereClause = { userId: value };
      else if (type === 'sessionId') whereClause = { sessionId: value };

      const dbCart = await prisma.cart.findFirst({
        where: whereClause,
        include: {
          items: {
            include: {
              product: { include: { images: { take: 1 } } },
              variant: true,
            },
          },
        },
      });

      if (dbCart) {
        // 3. Warm-up Redis
        const formattedCart = this.formatCartForRedis(dbCart);
        await redis.setEx(cartKey, CART_TTL, JSON.stringify(formattedCart));
        return formattedCart;
      }

      return null;
    } catch (error) {
      console.error('CartService.getCart Error:', error);
      throw error;
    }
  }

  /**
   * Create new cart (DB -> Redis)
   */
  async createCart(data) {
    const dbCart = await prisma.cart.create({
      data: {
        sessionId: data.sessionId || null,
        userId: data.userId || null,
      },
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1 } } },
            variant: true,
          },
        },
      },
    });

    const formattedCart = this.formatCartForRedis(dbCart);
    
    // Save to Redis
    const redis = await getRedisClient();
    const identifier = dbCart.userId ? { userId: dbCart.userId } 
                     : (dbCart.sessionId ? { sessionId: dbCart.sessionId } : { cartId: dbCart.id });
    const cartKey = this.getCartKey(identifier);
    await redis.setEx(cartKey, CART_TTL, JSON.stringify(formattedCart));

    return formattedCart;
  }

  /**
   * Sync a modified Cart to Redis
   */
  async syncToRedis(dbCart) {
    const formattedCart = this.formatCartForRedis(dbCart);
    const redis = await getRedisClient();
    
    // Cache under multiple keys for easier lookup later
    const keys = [];
    keys.push(this.getCartKey({ cartId: dbCart.id }));
    if (dbCart.userId) keys.push(this.getCartKey({ userId: dbCart.userId }));
    if (dbCart.sessionId) keys.push(this.getCartKey({ sessionId: dbCart.sessionId }));

    for (const key of keys) {
      await redis.setEx(key, CART_TTL, JSON.stringify(formattedCart));
    }
    return formattedCart;
  }

  /**
   * Add item to Cart
   */
  async addItem(cartId, { productId, variantId, quantity, price }) {
    // 1. Update DB (Write-aside)
    // First, find if item exists
    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId, productId, variantId },
    });

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId, productId, variantId, quantity, price },
      });
    }

    // Update cart timestamp
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    // Fetch updated cart to sync to Redis
    const updatedCart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1 } } },
            variant: true,
          },
        },
      },
    });

    // 2. Sync to Redis
    return await this.syncToRedis(updatedCart);
  }

  /**
   * Update cart item quantity
   */
  async updateItemQuantity(cartId, itemId, quantity) {
    if (quantity === 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      await prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1 } } },
            variant: true,
          },
        },
      },
    });

    return await this.syncToRedis(updatedCart);
  }

  /**
   * Remove item from cart
   */
  async removeItem(cartId, itemId) {
    await prisma.cartItem.delete({ where: { id: itemId } });
    
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1 } } },
            variant: true,
          },
        },
      },
    });

    return await this.syncToRedis(updatedCart);
  }

  /**
   * Clear all items in cart
   */
  async clearCart(cartId) {
    await prisma.cartItem.deleteMany({ where: { cartId } });
    
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: { items: true }, // Should be empty now
    });

    return await this.syncToRedis(updatedCart);
  }
}

export default new CartService();
