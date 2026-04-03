import express from "express";
import { optionalAuth } from "../middlewares/auth.js";
import {
    getAllProducts,
    getProductByHandle,
    getFeaturedProducts,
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
router.get("/:id/variants", getProductVariants);                    // GET /api/products/:id/variants
router.get("/:handle", getProductByHandle);                         // GET /api/products/:handle

export default router;