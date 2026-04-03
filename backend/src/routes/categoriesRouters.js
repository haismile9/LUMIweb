import express from "express";
import {
    getAllCategories,
    getCategoryBySlug,
    getCategoryProducts,
} from "../controllers/categoriesControllers.js";

const router = express.Router();

// Public routes
router.get("/", getAllCategories);                        // GET /api/categories

// Slug-based routes (must be after specific routes)
router.get("/:slug", getCategoryBySlug);                  // GET /api/categories/:slug
router.get("/:slug/products", getCategoryProducts);       // GET /api/categories/:slug/products

export default router;
