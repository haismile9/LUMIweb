import express from 'express';
import {
    validateCoupon,
} from '../controllers/couponsControllers.js';

import {
    getCoupons,
    getCouponById,
    createCoupon,
    updateCoupon,
    deleteCoupon,
} from '../controllers/admin/couponsControllers.js';
import { protect, optionalAuth, protectAdmin } from '../middlewares/auth.js';

const router = express.Router();

// ==================== PUBLIC ROUTES ====================
// Validate coupon (có thể dùng optionalAuth để check per-user limit)
router.post('/validate', optionalAuth, validateCoupon);

// ==================== ADMIN ROUTES ====================
// CRUD coupons
router.get('/', protectAdmin, getCoupons);
router.get('/:id', protectAdmin, getCouponById);
router.post('/', protectAdmin, createCoupon);
router.put('/:id', protectAdmin, updateCoupon);
router.delete('/:id', protectAdmin, deleteCoupon);

export default router;
