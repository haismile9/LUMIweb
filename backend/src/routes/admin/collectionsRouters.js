import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  createCollection,
  addProductsToCollection,
  removeProductsFromCollection,
  getCollectionById,
  updateCollection,
  deleteCollection,
} from "../../controllers/admin/collectionsControllers.js";

const router = express.Router();

router.post("/", protectAdmin, createCollection);
router.get("/id/:id", protectAdmin, getCollectionById);
router.put("/:id", protectAdmin, updateCollection);
router.delete("/:id", protectAdmin, deleteCollection);
router.post("/:id/products", protectAdmin, addProductsToCollection);
router.delete("/:id/products", protectAdmin, removeProductsFromCollection);

export default router;
