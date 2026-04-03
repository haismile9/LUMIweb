import { 
    createUser, 
    getAllUsers, 
    getUserById,
    updateUser,
    deleteUser,
    hardDeleteUser
} from "../controllers/admin/usersControllers.js";
import express from "express";
import { protect, protectAdmin } from "../middlewares/auth.js";

const router = express.Router();

// Admin routes (Redis Session)
router.get("/", protectAdmin, getAllUsers);
router.get("/:id", protectAdmin, getUserById);
router.post("/", protectAdmin, createUser);
router.patch("/:id", protectAdmin, updateUser);
router.delete("/:id", protectAdmin, deleteUser);
router.delete("/:id/hard", protectAdmin, hardDeleteUser);

export default router;