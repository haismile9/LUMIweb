import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  getShippingMethodById,
  createShippingMethod,
  updateShippingMethod,
  deleteShippingMethod,
} from "../../controllers/admin/shippingControllers.js";

const router = express.Router();

router.get("/:id", protectAdmin, getShippingMethodById);
router.post("/", protectAdmin, createShippingMethod);
router.put("/:id", protectAdmin, updateShippingMethod);
router.delete("/:id", protectAdmin, deleteShippingMethod);

export default router;
