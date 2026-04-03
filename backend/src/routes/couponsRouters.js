import express from 'express';
import {
    validateCoupon,
} from '../controllers/couponsControllers.js';
import { optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

// ==================== PUBLIC ROUTES ====================
// Validate coupon (có thể dùng optionalAuth để check per-user limit)
router.post('/validate', optionalAuth, validateCoupon);

export default router;
