import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  getCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from "../../controllers/admin/couponsControllers.js";

const router = express.Router();

router.get("/", protectAdmin, getCoupons);
router.get("/:id", protectAdmin, getCouponById);
router.post("/", protectAdmin, createCoupon);
router.put("/:id", protectAdmin, updateCoupon);
router.delete("/:id", protectAdmin, deleteCoupon);

export default router;
