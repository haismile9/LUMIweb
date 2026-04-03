import express from "express";
import {
    getAllCollections,
    getCollectionByHandle,
    getCollectionProducts,
} from "../controllers/collectionsControllers.js";

const router = express.Router();

// Public routes
router.get("/", getAllCollections);                           // GET /api/collections
router.get("/:handle/products", getCollectionProducts);       // GET /api/collections/:handle/products
router.get("/:handle", getCollectionByHandle);                // GET /api/collections/:handle

export default router;
