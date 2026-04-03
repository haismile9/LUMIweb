import express from 'express';
import {
    getShippingMethods,
    calculateShippingFee,
} from '../controllers/shippingControllers.js';
import { optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

// ==================== PUBLIC ROUTES ====================
// Lấy danh sách shipping methods (chỉ active)
router.get('/', optionalAuth, getShippingMethods);

// Tính phí vận chuyển
router.post('/calculate', calculateShippingFee);

export default router;
