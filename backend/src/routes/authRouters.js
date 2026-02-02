import { 
    getMe, 
    login, 
    register,
    logout,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendVerification,
    refreshToken,
    getSessions,
    revokeSession,
    updateProfile,
    changePassword,
    // Admin auth
    adminLogin,
    adminLogout,
    getAdminMe,
    getAdminSessionsList,
    revokeAdminSessionById,
    revokeAllAdminSessionsHandler,
} from "../controllers/authControllers.js";
import express from "express";
import { protect, protectAdmin } from "../middlewares/auth.js";

const router = express.Router();

// ============================================================================
// PUBLIC ROUTES
// ============================================================================
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-email", verifyEmail);
router.post("/refresh", refreshToken);

// ============================================================================
// CUSTOMER PROTECTED ROUTES (JWT đơn giản)
// ============================================================================
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);
router.post("/resend-verification", protect, resendVerification);
router.get("/sessions", protect, getSessions);
router.delete("/sessions/:id", protect, revokeSession);
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);

// ============================================================================
// ADMIN ROUTES (Redis Session - Bảo mật cao)
// ============================================================================
router.post("/admin/login", adminLogin);
router.post("/admin/logout", protectAdmin, adminLogout);
router.get("/admin/me", protectAdmin, getAdminMe);
router.get("/admin/sessions", protectAdmin, getAdminSessionsList);
router.delete("/admin/sessions/:id", protectAdmin, revokeAdminSessionById);
router.delete("/admin/sessions", protectAdmin, revokeAllAdminSessionsHandler);

export default router;

