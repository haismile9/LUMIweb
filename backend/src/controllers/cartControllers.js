import prisma from '../config/db.js';
import cartService from '../services/cartService.js';

function canAccessCart(cart, userId) {
  if (!cart) return false;
  if (!cart.userId) return true;
  return Boolean(userId) && cart.userId === userId;
}

/**
 * GET /api/cart?sessionId=xxx&cartId=xxx
 * Get or create cart by sessionId, cartId, or userId
 */
export const getOrCreateCart = async (req, res) => {
  try {
    const { sessionId, cartId } = req.query;
    const userId = req.user?.id;

    if (!sessionId && !userId && !cartId) {
      return res.status(400).json({
        success: false,
        message: 'SessionId, cartId, or authenticated user required',
      });
    }

    let identifier = null;
    if (userId) identifier = { userId };
    else if (sessionId) identifier = { sessionId };
    else if (cartId) identifier = { cartId };

    // 1. Get from Hybrid Cache (Redis -> DB)
    let cart = null;
    if (cartId) cart = await cartService.getCart({ cartId });
    if (!cart && userId) cart = await cartService.getCart({ userId });
    if (!cart && sessionId) cart = await cartService.getCart({ sessionId });

    // Check access if cart exists
    if (cart && cart.userId && cart.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden',
      });
    }

    // 2. Create if not exists
    if (!cart) {
      cart = await cartService.createCart({ sessionId, userId });
    }

    res.json({
      success: true,
      data: cart,
    });
  } catch (error) {
    console.error('Get or create cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get or create cart',
      error: error.message,
    });
  }
};

/**
 * POST /api/cart
 * Create new cart
 */
export const createCart = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const userId = req.user?.id;

    const cart = await cartService.createCart({ sessionId, userId });

    res.status(201).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    console.error('Create cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create cart',
      error: error.message,
    });
  }
};

/**
 * POST /api/cart/:cartId/items
 * Add item to cart
 */
export const addCartItem = async (req, res) => {
  try {
    const { cartId } = req.params;
    const { productId, variantId, quantity } = req.body;
    const userId = req.user?.id;

    if (!productId || !quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'ProductId and valid quantity required',
      });
    }

    if (!variantId) {
      return res.status(400).json({
        success: false,
        message: 'VariantId is required',
      });
    }

    // Verify access
    const cart = await prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found. Please create/get cart again.',
      });
    }

    if (!canAccessCart(cart, userId)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden',
      });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!variant) {
      return res.status(404).json({ success: false, message: 'Variant not found' });
    }

    if (variant.productId !== productId) {
      return res.status(400).json({ success: false, message: 'Variant does not belong to the selected product' });
    }

    if (variant.inventoryQuantity < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient inventory',
        available: variant.inventoryQuantity,
      });
    }

    // Perform Add and Cache update
    const updatedCart = await cartService.addItem(cartId, {
      productId,
      variantId,
      quantity,
      price: variant.price,
    });

    res.json({
      success: true,
      data: updatedCart,
    });
  } catch (error) {
    console.error('Add cart item error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart',
      error: error.message,
    });
  }
};

/**
 * PUT /api/cart/:cartId/items/:itemId
 * Update cart item quantity
 */
export const updateCartItem = async (req, res) => {
  try {
    const { cartId, itemId } = req.params;
    const { quantity } = req.body;

    if (quantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be >= 0',
      });
    }

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { variant: true },
    });

    const existingCart = await prisma.cart.findUnique({ where: { id: cartId } });

    if (!item || item.cartId !== cartId || !canAccessCart(existingCart, req.user?.id)) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found',
      });
    }

    if (item.variantId && quantity > 0) {
      if (item.variant.inventoryQuantity < quantity) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient inventory',
          available: item.variant.inventoryQuantity,
        });
      }
    }

    const updatedCart = await cartService.updateItemQuantity(cartId, itemId, quantity);

    res.json({
      success: true,
      data: updatedCart,
    });
  } catch (error) {
    console.error('Update cart item error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cart item',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/cart/:cartId/items/:itemId
 * Remove item from cart
 */
export const removeCartItem = async (req, res) => {
  try {
    const { cartId, itemId } = req.params;

    const existingCart = await prisma.cart.findUnique({ where: { id: cartId } });
    const item = await prisma.cartItem.findUnique({ where: { id: itemId } });

    if (!item || item.cartId !== cartId || !canAccessCart(existingCart, req.user?.id)) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found',
      });
    }

    const updatedCart = await cartService.removeItem(cartId, itemId);

    res.json({
      success: true,
      data: updatedCart,
    });
  } catch (error) {
    console.error('Remove cart item error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove cart item',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/cart/:cartId
 * Clear cart (delete all items)
 */
export const clearCart = async (req, res) => {
  try {
    const { cartId } = req.params;

    const existingCart = await prisma.cart.findUnique({ where: { id: cartId } });

    if (!canAccessCart(existingCart, req.user?.id)) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found',
      });
    }

    const updatedCart = await cartService.clearCart(cartId);

    res.json({
      success: true,
      message: 'Cart cleared successfully',
      data: updatedCart,
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart',
      error: error.message,
    });
  }
};

/**
 * POST /api/cart/merge
 * Merge session cart into user cart after login
 */
export const mergeCarts = async (req, res) => {
  try {
    const { sessionCartId, userCartId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!sessionCartId) {
      return res.status(400).json({ success: false, message: 'Session cart ID required' });
    }

    const sessionCart = await prisma.cart.findUnique({
      where: { id: sessionCartId },
      include: { items: true },
    });

    if (!sessionCart) {
      return res.status(404).json({ success: false, message: 'Session cart not found' });
    }

    let userCart = userCartId
      ? await prisma.cart.findUnique({ where: { id: userCartId } })
      : await prisma.cart.findFirst({ where: { userId } });

    if (userCart && !canAccessCart(userCart, userId)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    if (!userCart) {
      userCart = await prisma.cart.create({ data: { userId } });
    }

    // Merge items
    for (const item of sessionCart.items) {
      const existingItem = await prisma.cartItem.findFirst({
        where: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
        },
      });

      if (existingItem) {
        await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: existingItem.quantity + item.quantity },
        });
      } else {
        await prisma.cartItem.update({
          where: { id: item.id },
          data: { cartId: userCart.id },
        });
      }
    }

    await prisma.cart.delete({ where: { id: sessionCartId } });

    const mergedCart = await prisma.cart.findUnique({
      where: { id: userCart.id },
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1 } } },
            variant: true,
          },
        },
      },
    });

    // Sync final merged cart to Redis
    const updatedRedisCart = await cartService.syncToRedis(mergedCart);

    res.json({
      success: true,
      data: updatedRedisCart,
    });
  } catch (error) {
    console.error('Merge carts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to merge carts',
      error: error.message,
    });
  }
};
