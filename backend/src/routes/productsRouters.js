import express from "express";
import { protectAdmin, optionalAuth } from "../middlewares/auth.js";
import { uploadProductImages, handleUploadError } from "../config/upload.js";
import {
    getAllProducts,
    getProductByHandle,
    getProductById,
    getFeaturedProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    restoreProduct,
    getProductVariants,
    checkVariantAvailability,
    searchProducts,
} from "../controllers/productsControllers.js";

const router = express.Router();

// Public routes (with optional auth for admin features)
router.get("/", optionalAuth, getAllProducts);                      // GET /api/products
router.get("/featured", getFeaturedProducts);                       // GET /api/products/featured
router.get("/search", searchProducts);                              // GET /api/products/search
router.post("/variants/check-availability", checkVariantAvailability); // POST /api/products/variants/check-availability
router.get("/:handle", getProductByHandle);                         // GET /api/products/:handle
router.get("/id/:id", optionalAuth, getProductById);                // GET /api/products/id/:id
router.get("/:id/variants", getProductVariants);                    // GET /api/products/:id/variants

// Admin routes (Redis Session)
router.post("/", protectAdmin, uploadProductImages, handleUploadError, createProduct);        // POST /api/products
router.put("/:id", protectAdmin, uploadProductImages, handleUploadError, updateProduct);      // PUT /api/products/:id
router.put("/:id/restore", protectAdmin, restoreProduct);      // PUT /api/products/:id/restore
router.delete("/:id", protectAdmin, deleteProduct);            // DELETE /api/products/:id

export default router;