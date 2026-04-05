import prisma from '../config/db.js';

function canAccessCart(cart, userId) {
  if (!cart) {
    return false;
  }

  if (!cart.userId) {
    return true;
  }

  return Boolean(userId) && cart.userId === userId;
}

/**
 * Calculate cart totals
 */
function calculateCartTotals(items) {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => {
    const itemPrice = parseFloat(item.price) * item.quantity;
    return sum + itemPrice;
  }, 0);
  
  return { totalItems, totalPrice: totalPrice.toFixed(2) };
}

/**
 * Format cart response with totals
 */
function formatCartResponse(cart) {
  const { totalItems, totalPrice } = calculateCartTotals(cart.items);
  
  return {
    id: cart.id,
    sessionId: cart.sessionId,
    userId: cart.userId,
    items: cart.items.map(item => ({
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
    totalPrice: parseFloat(totalPrice),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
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

    // Find existing cart by cartId, sessionId, or userId (priority order)
    let cart = null;
    
    if (cartId) {
      cart = await prisma.cart.findUnique({
        where: { id: cartId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { take: 1 },
                },
              },
              variant: true,
            },
          },
        },
      });

      if (cart && !canAccessCart(cart, userId)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden',
        });
      }
    }
    
    if (!cart && userId) {
      cart = await prisma.cart.findFirst({
        where: { userId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { take: 1 },
                },
              },
              variant: true,
            },
          },
        },
      });
    }
    
    if (!cart && sessionId) {
      cart = await prisma.cart.findFirst({
        where: { sessionId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { take: 1 },
                },
              },
              variant: true,
            },
          },
        },
      });
    }

    // Create new cart if not exists
    if (!cart) {
      cart = await prisma.cart.create({
        data: {
          sessionId: sessionId || null,
          userId: userId || null,
        },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { take: 1 },
                },
              },
              variant: true,
            },
          },
        },
      });
    }

    res.json({
      success: true,
      data: formatCartResponse(cart),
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

    const cart = await prisma.cart.create({
      data: {
        sessionId: sessionId || null,
        userId: userId || null,
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      data: formatCartResponse(cart),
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

    // Validate input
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

    // Ensure cart exists before creating cart item to avoid FK constraint errors.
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

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // If variantId provided, check if it exists
    if (variantId) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: variantId },
      });

      if (!variant) {
        return res.status(404).json({
          success: false,
          message: 'Variant not found',
        });
      }

      if (variant.productId !== productId) {
        return res.status(400).json({
          success: false,
          message: 'Variant does not belong to the selected product',
        });
      }

      // Check availability
      if (variant.inventoryQuantity < quantity) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient inventory',
          available: variant.inventoryQuantity,
        });
      }
    }

    // Check if item already exists in cart
    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId,
        productId,
        variantId,
      },
    });

    let cartItem;

    if (existingItem) {
      // Update quantity
      cartItem = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: existingItem.quantity + quantity,
        },
      });
    } else {
      // Get price from variant or product
      const variant = await prisma.productVariant.findUnique({
        where: { id: variantId },
      });
      const price = variant.price;

      // Create new cart item
      cartItem = await prisma.cartItem.create({
        data: {
          cartId,
          productId,
          variantId,
          quantity,
          price,
        },
      });
    }

    // Update cart updatedAt
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    // Get updated cart
    const updatedCart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: formatCartResponse(updatedCart),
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

    // Check if item exists
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { variant: true },
    });

    const existingCart = await prisma.cart.findUnique({
      where: { id: cartId },
    });

    if (!item || item.cartId !== cartId || !canAccessCart(existingCart, req.user?.id)) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found',
      });
    }

    // Check inventory if variant exists
    if (item.variantId && quantity > 0) {
      if (item.variant.inventoryQuantity < quantity) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient inventory',
          available: item.variant.inventoryQuantity,
        });
      }
    }

    // If quantity is 0, delete the item
    if (quantity === 0) {
      await prisma.cartItem.delete({
        where: { id: itemId },
      });
    } else {
      // Update quantity
      await prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    // Update cart updatedAt
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    // Get updated cart
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: formatCartResponse(cart),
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

    const existingCart = await prisma.cart.findUnique({
      where: { id: cartId },
    });

    // Check if item exists
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.cartId !== cartId || !canAccessCart(existingCart, req.user?.id)) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found',
      });
    }

    // Delete item
    await prisma.cartItem.delete({
      where: { id: itemId },
    });

    // Update cart updatedAt
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    // Get updated cart
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: formatCartResponse(cart),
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

    // Check if cart exists
    const existingCart = await prisma.cart.findUnique({
      where: { id: cartId },
    });

    if (!canAccessCart(existingCart, req.user?.id)) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found',
      });
    }

    // Delete all items
    await prisma.cartItem.deleteMany({
      where: { cartId },
    });

    // Update cart
    await prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
    });

    res.json({
      success: true,
      message: 'Cart cleared successfully',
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
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!sessionCartId) {
      return res.status(400).json({
        success: false,
        message: 'Session cart ID required',
      });
    }

    // Get session cart
    const sessionCart = await prisma.cart.findUnique({
      where: { id: sessionCartId },
      include: { items: true },
    });

    if (!sessionCart) {
      return res.status(404).json({
        success: false,
        message: 'Session cart not found',
      });
    }

    // Get or create user cart
    let userCart = userCartId
      ? await prisma.cart.findUnique({ where: { id: userCartId } })
      : await prisma.cart.findFirst({ where: { userId } });

    if (userCart && !canAccessCart(userCart, userId)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden',
      });
    }

    if (!userCart) {
      userCart = await prisma.cart.create({
        data: { userId },
      });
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
        // Update quantity
        await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: existingItem.quantity + item.quantity,
          },
        });
      } else {
        // Move item to user cart
        await prisma.cartItem.update({
          where: { id: item.id },
          data: { cartId: userCart.id },
        });
      }
    }

    // Delete session cart
    await prisma.cart.delete({
      where: { id: sessionCartId },
    });

    // Get merged cart
    const mergedCart = await prisma.cart.findUnique({
      where: { id: userCart.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: formatCartResponse(mergedCart),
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
