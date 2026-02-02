import express from 'express';
import {
    createVNPayPayment,
    vnpayReturn,
    vnpayIPN,
    getVNPayBankList,
    createMoMoPaymentHandler,
    momoReturn,
    momoIPN,
    getPaymentMethods,
} from '../controllers/paymentsControllers.js';

const router = express.Router();

// ==================== PUBLIC ROUTES ====================

// Get available payment methods
router.get('/methods', getPaymentMethods);

// ==================== VNPAY ====================
// Create VNPay payment
router.post('/vnpay/create', createVNPayPayment);

// VNPay return URL (redirect từ VNPay sau khi thanh toán)
router.get('/vnpay/return', vnpayReturn);

// VNPay IPN (Instant Payment Notification - server to server)
router.get('/vnpay/ipn', vnpayIPN);

// Get VNPay bank list
router.get('/vnpay/banks', getVNPayBankList);

// ==================== MOMO ====================
// Create MoMo payment
router.post('/momo/create', createMoMoPaymentHandler);

// MoMo return URL (redirect từ MoMo sau khi thanh toán)
router.get('/momo/return', momoReturn);

// MoMo IPN (server to server notification)
router.post('/momo/ipn', momoIPN);

export default router;
