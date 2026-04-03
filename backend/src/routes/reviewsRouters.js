import express from 'express';
import {
    createReview,
    getProductReviews,
    getMyReviews,
    updateReview,
    deleteReview,
    markHelpful,
    checkReviewStatus,
    uploadReviewPhotos,
} from '../controllers/reviewsControllers.js';
import { protect, optionalAuth } from '../middlewares/auth.js';
import { upload } from '../config/upload.js';

const router = express.Router();

// Public routes
router.get('/product/:productId', optionalAuth, getProductReviews); // Get product reviews (with optional user context)

// Authenticated routes - Review CRUD
router.post('/', protect, createReview); // Create review
router.post('/check-status', protect, checkReviewStatus); // Check review status for products
router.get('/me', protect, getMyReviews); // Get my reviews
router.put('/:id', protect, updateReview); // Update review
router.delete('/:id', protect, deleteReview); // Delete review
router.post('/:id/helpful', markHelpful); // Mark review helpful/unhelpful (public)

// Authenticated routes - Photo Upload (Multi-Bucket)
router.post('/upload-photos', protect, upload.array('photos', 5), uploadReviewPhotos); // Upload review photos (max 5)

export default router;
