import express from "express";
import { getDashboardStats, getRevenueStats } from "../../controllers/admin/statsControllers.js";
import { protectAdmin } from "../../middlewares/auth.js";

const router = express.Router();

router.get("/dashboard", protectAdmin, getDashboardStats);
router.get("/revenue", protectAdmin, getRevenueStats);

export default router;
