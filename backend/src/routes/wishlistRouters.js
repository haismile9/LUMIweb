import express from 'express';
import {
    getWishlist,
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    checkWishlist,
} from '../controllers/wishlistControllers.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router();

// All wishlist routes require authentication
router.get('/', protect, getWishlist); // Get wishlist
router.post('/', protect, addToWishlist); // Add to wishlist
router.delete('/', protect, clearWishlist); // Clear wishlist
router.get('/check/:productId', protect, checkWishlist); // Check if product in wishlist
router.delete('/:productId', protect, removeFromWishlist); // Remove from wishlist

export default router;
