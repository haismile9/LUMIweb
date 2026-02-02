import express from 'express';
import * as cartController from '../controllers/cartControllers.js';
import { optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

/**
 * Cart Routes
 * Base path: /api/cart
 */

// Get or create cart (with optional auth)
router.get('/', optionalAuth, cartController.getOrCreateCart);

// Create new cart
router.post('/', optionalAuth, cartController.createCart);

// Add item to cart
router.post('/:cartId/items', cartController.addCartItem);

// Update cart item quantity
router.put('/:cartId/items/:itemId', cartController.updateCartItem);

// Remove item from cart
router.delete('/:cartId/items/:itemId', cartController.removeCartItem);

// Clear cart (delete all items)
router.delete('/:cartId', cartController.clearCart);

// Merge session cart into user cart (requires auth)
router.post('/merge', optionalAuth, cartController.mergeCarts);

export default router;
