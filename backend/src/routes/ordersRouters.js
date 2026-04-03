import express from 'express';
import {
    createOrder,
    getOrderByNumber,
    getMyOrders,
    cancelOrder,
} from '../controllers/ordersControllers.js';
import {
    getOrders,
    getOrderById,
    updateOrderStatus,
    updatePaymentStatus,
    updateOrderTracking,
    getOrderStats,
} from '../controllers/admin/ordersControllers.js';
import { protect, protectAdmin, optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

// Public routes
router.post('/', optionalAuth, createOrder); // Create order (guest or authenticated)
router.get('/number/:orderNumber', optionalAuth, getOrderByNumber); // Track order by number (optional auth)

// Authenticated routes
router.get('/me', protect, getMyOrders); // Get my orders
router.post('/:id/cancel', protect, cancelOrder); // Cancel my order

// Admin routes (Redis Session)
router.get('/stats/summary', protectAdmin, getOrderStats); // Get order statistics
router.get('/', protectAdmin, getOrders); // Get all orders
router.get('/:id', protectAdmin, getOrderById); // Get order details
router.patch('/:id/status', protectAdmin, updateOrderStatus); // Update order status
router.patch('/:id/payment-status', protectAdmin, updatePaymentStatus); // Update payment status
router.patch('/:id/tracking', protectAdmin, updateOrderTracking); // Update tracking info

export default router;
