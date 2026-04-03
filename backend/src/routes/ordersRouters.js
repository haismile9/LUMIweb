import express from 'express';
import {
    createOrder,
    getOrderByNumber,
    getMyOrders,
    cancelOrder,
} from '../controllers/ordersControllers.js';
import { protect, optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

// Public routes
router.post('/', optionalAuth, createOrder); // Create order (guest or authenticated)
router.get('/number/:orderNumber', optionalAuth, getOrderByNumber); // Track order by number (optional auth)

// Authenticated routes
router.get('/me', protect, getMyOrders); // Get my orders
router.post('/:id/cancel', protect, cancelOrder); // Cancel my order

export default router;
