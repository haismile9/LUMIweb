import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
} from "../../controllers/admin/categoriesControllers.js";

const router = express.Router();

router.post("/", protectAdmin, createCategory);
router.put("/reorder", protectAdmin, reorderCategories);
router.get("/id/:id", protectAdmin, getCategoryById);
router.put("/:id", protectAdmin, updateCategory);
router.delete("/:id", protectAdmin, deleteCategory);

export default router;
