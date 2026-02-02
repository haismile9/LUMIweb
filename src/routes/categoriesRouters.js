import express from "express";
import { protectAdmin } from "../middlewares/auth.js";
import {
    getAllCategories,
    getCategoryById,
    getCategoryBySlug,
    getCategoryProducts,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
} from "../controllers/categoriesControllers.js";

const router = express.Router();

// Public routes
router.get("/", getAllCategories);                        // GET /api/categories

// Admin routes (Redis Session) - MUST come before :slug routes
router.post("/", protectAdmin, createCategory);           // POST /api/categories
router.put("/reorder", protectAdmin, reorderCategories);  // PUT /api/categories/reorder

// ID-based routes for admin (check for valid CUID format)
router.get("/id/:id", getCategoryById);                   // GET /api/categories/id/:id
router.put("/:id", protectAdmin, updateCategory);         // PUT /api/categories/:id
router.delete("/:id", protectAdmin, deleteCategory);               // DELETE /api/categories/:id

// Slug-based routes (must be after specific routes)
router.get("/:slug", getCategoryBySlug);                  // GET /api/categories/:slug
router.get("/:slug/products", getCategoryProducts);       // GET /api/categories/:slug/products

export default router;
