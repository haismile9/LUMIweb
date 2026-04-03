import express from "express";
import { protectAdmin, optionalAuth } from "../middlewares/auth.js";
import { uploadProductImages, handleUploadError } from "../config/upload.js";
import {
    getAllProducts,
    getProductByHandle,
    getFeaturedProducts,
    getProductVariants,
    checkVariantAvailability,
    searchProducts,
} from "../controllers/productsControllers.js";
import {
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    restoreProduct,
} from "../controllers/admin/productsControllers.js";

const router = express.Router();

// Public routes (with optional auth for admin features)
router.get("/", optionalAuth, getAllProducts);                      // GET /api/products
router.get("/featured", getFeaturedProducts);                       // GET /api/products/featured
router.get("/search", searchProducts);                              // GET /api/products/search
router.post("/variants/check-availability", checkVariantAvailability); // POST /api/products/variants/check-availability
router.get("/id/:id", protectAdmin, getProductById);                // GET /api/products/id/:id
router.get("/:id/variants", getProductVariants);                    // GET /api/products/:id/variants
router.get("/:handle", getProductByHandle);                         // GET /api/products/:handle

// Admin routes (Redis Session)
router.post("/", protectAdmin, uploadProductImages, handleUploadError, createProduct);        // POST /api/products
router.put("/:id", protectAdmin, uploadProductImages, handleUploadError, updateProduct);      // PUT /api/products/:id
router.put("/:id/restore", protectAdmin, restoreProduct);      // PUT /api/products/:id/restore
router.delete("/:id", protectAdmin, deleteProduct);            // DELETE /api/products/:id

export default router;