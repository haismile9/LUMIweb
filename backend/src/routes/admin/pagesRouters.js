import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  getAllPages,
  getPageById,
  createPage,
  updatePage,
  deletePage,
  publishPage,
  unpublishPage,
} from "../../controllers/admin/pagesControllers.js";

const router = express.Router();

router.get("/", protectAdmin, getAllPages);
router.get("/id/:id", protectAdmin, getPageById);
router.post("/", protectAdmin, createPage);
router.put("/:id", protectAdmin, updatePage);
router.delete("/:id", protectAdmin, deletePage);
router.patch("/:id/publish", protectAdmin, publishPage);
router.patch("/:id/unpublish", protectAdmin, unpublishPage);

export default router;
