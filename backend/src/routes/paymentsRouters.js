import express from 'express';
import {
    createPayment,
    handleReturn,
    handleWebhook,
    getProviderInfo,
    getPaymentMethods,
} from '../controllers/paymentController.js';

const router = express.Router();

/**
 * Public Payment Routes
 * Unified endpoint structure for all payment providers
 */

// Create payment request
// POST /api/payments/create { orderId, method: 'VNPAY'|'MOMO'|'SEPAY', bankCode?, requestType? }
router.post('/create', createPayment);

// Handle return from payment provider
// GET /api/payments/return/:provider
router.get('/return/:provider', handleReturn);

// Handle webhook/IPN from payment provider
// POST /api/payments/webhook/:provider
router.post('/webhook/:provider', handleWebhook);

// Get provider information (banks, etc.)
// GET /api/payments/vnpay/info/banks
router.get('/:provider/info/:action', getProviderInfo);

// Get available payment methods
// GET /api/payments/methods
router.get('/methods', getPaymentMethods);

export default router;
