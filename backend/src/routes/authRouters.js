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
    loginwithGoogle,
} from "../controllers/authControllers.js";
import express from "express";
import { protect } from "../middlewares/auth.js";

const router = express.Router();

// ============================================================================
// PUBLIC ROUTES
// ============================================================================
router.post("/register", register);
router.post("/login", login);
router.post("/login-google", loginwithGoogle);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-email", verifyEmail);
router.post("/refresh", refreshToken);

// ============================================================================
// CUSTOMER PROTECTED ROUTES (JWT đơn giản)
// ============================================================================
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);
router.post("/resend-verification", resendVerification);
router.get("/sessions", protect, getSessions);
router.delete("/sessions/:id", protect, revokeSession);
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);

export default router;

