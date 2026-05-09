import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import { uploadProductImages, handleUploadError } from "../../config/upload.js";
import {
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  bulkUpdateVariants,
} from "../../controllers/admin/productsControllers.js";

const router = express.Router();

router.get("/id/:id", protectAdmin, getProductById);
router.post("/", protectAdmin, uploadProductImages, handleUploadError, createProduct);
router.put("/:id", protectAdmin, uploadProductImages, handleUploadError, updateProduct);
router.put("/:productId/variants", protectAdmin, bulkUpdateVariants);
router.put("/:id/restore", protectAdmin, restoreProduct);
router.delete("/:id", protectAdmin, deleteProduct);

export default router;
