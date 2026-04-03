import express from 'express';
import {
    getShippingMethods,
    calculateShippingFee,
} from '../controllers/shippingControllers.js';
import {
    getShippingMethodById,
    createShippingMethod,
    updateShippingMethod,
    deleteShippingMethod,
} from '../controllers/admin/shippingControllers.js';
import { optionalAuth, protectAdmin } from '../middlewares/auth.js';

const router = express.Router();

// ==================== PUBLIC ROUTES ====================
// Lấy danh sách shipping methods (chỉ active)
router.get('/', optionalAuth, getShippingMethods);

// Tính phí vận chuyển
router.post('/calculate', calculateShippingFee);

// ==================== ADMIN ROUTES ====================
router.get('/:id', protectAdmin, getShippingMethodById);
router.post('/', protectAdmin, createShippingMethod);
router.put('/:id', protectAdmin, updateShippingMethod);
router.delete('/:id', protectAdmin, deleteShippingMethod);

export default router;
