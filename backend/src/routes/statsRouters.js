import express from 'express';
import { getDashboardStats, getRevenueStats } from '../controllers/admin/statsControllers.js';
import { protectAdmin } from '../middlewares/auth.js';

const router = express.Router();

/**
 * Stats Routes
 * All routes require admin authentication
 */

// GET /api/stats/dashboard - Comprehensive dashboard statistics
router.get('/dashboard', protectAdmin, getDashboardStats);

// GET /api/stats/revenue - Detailed revenue statistics
router.get('/revenue', protectAdmin, getRevenueStats);

export default router;
