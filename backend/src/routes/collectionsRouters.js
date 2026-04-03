import express from "express";
import { protectAdmin } from "../middlewares/auth.js";
import {
    getAllCollections,
    getCollectionByHandle,
    getCollectionProducts,
} from "../controllers/collectionsControllers.js";
import {
    createCollection,
    addProductsToCollection,
    removeProductsFromCollection,
    getCollectionById,
    updateCollection,
    deleteCollection,
} from "../controllers/admin/collectionsControllers.js";

const router = express.Router();

// Public routes
router.get("/", getAllCollections);                           // GET /api/collections
router.get("/:handle/products", getCollectionProducts);       // GET /api/collections/:handle/products
router.get("/:handle", getCollectionByHandle);                // GET /api/collections/:handle

// Admin routes (Redis Session)
router.post("/", protectAdmin, createCollection);                    // POST /api/collections
router.get("/id/:id", protectAdmin, getCollectionById);              // GET /api/collections/id/:id
router.put("/:id", protectAdmin, updateCollection);                  // PUT /api/collections/:id
router.delete("/:id", protectAdmin, deleteCollection);               // DELETE /api/collections/:id
router.post("/:id/products", protectAdmin, addProductsToCollection); // POST /api/collections/:id/products
router.delete("/:id/products", protectAdmin, removeProductsFromCollection); // DELETE /api/collections/:id/products

export default router;
