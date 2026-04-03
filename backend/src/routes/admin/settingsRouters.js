import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  createSetting,
  updateSetting,
  deleteSetting,
  bulkUpdateSettings,
} from "../../controllers/admin/settingsControllers.js";

const router = express.Router();

router.post("/", protectAdmin, createSetting);
router.put("/bulk", protectAdmin, bulkUpdateSettings);
router.put("/:key", protectAdmin, updateSetting);
router.delete("/:key", protectAdmin, deleteSetting);

export default router;
