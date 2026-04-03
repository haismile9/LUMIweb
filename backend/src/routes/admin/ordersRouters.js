import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  getOrders,
  getOrderById,
  updateOrderStatus,
  updatePaymentStatus,
  updateOrderTracking,
  getOrderStats,
} from "../../controllers/admin/ordersControllers.js";

const router = express.Router();

router.get("/stats/summary", protectAdmin, getOrderStats);
router.get("/", protectAdmin, getOrders);
router.get("/:id", protectAdmin, getOrderById);
router.patch("/:id/status", protectAdmin, updateOrderStatus);
router.patch("/:id/payment-status", protectAdmin, updatePaymentStatus);
router.patch("/:id/tracking", protectAdmin, updateOrderTracking);

export default router;
