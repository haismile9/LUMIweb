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
import {
    moderateReview,
    getAllReviews,
    approveReviewPhoto,
    deleteReviewPhoto,
} from '../controllers/admin/reviewsControllers.js';
import { protect, protectAdmin, optionalAuth } from '../middlewares/auth.js';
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

// Admin routes - Review Moderation (Redis Session)
router.get('/', protectAdmin, getAllReviews); // Get all reviews
router.patch('/:id/moderate', protectAdmin, moderateReview); // Moderate review

// Admin routes - Photo Moderation (Multi-Bucket)
router.patch('/photos/:filename/approve', protectAdmin, approveReviewPhoto); // Approve review photo
router.delete('/photos/:filename', protectAdmin, deleteReviewPhoto); // Delete review photo

export default router;
