import express from "express";
import { protectAdmin } from "../middlewares/auth.js";
import {
  adminLogin,
  adminLogout,
  getAdminMe,
  getAdminSessionsList,
  revokeAdminSessionById,
  revokeAllAdminSessionsHandler,
} from "../controllers/admin/adminControllers.js";

const router = express.Router();

// ============================================================================
// ADMIN AUTH ROUTES (Redis Session - Bảo mật cao)
// ============================================================================
router.post("/login", adminLogin);
router.post("/logout", protectAdmin, adminLogout);
router.get("/me", protectAdmin, getAdminMe);
router.get("/sessions", protectAdmin, getAdminSessionsList);
router.delete("/sessions/:id", protectAdmin, revokeAdminSessionById);
router.delete("/sessions", protectAdmin, revokeAllAdminSessionsHandler);

export default router;
