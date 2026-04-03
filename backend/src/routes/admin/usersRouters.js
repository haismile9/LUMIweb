import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  hardDeleteUser,
} from "../../controllers/admin/usersControllers.js";

const router = express.Router();

router.get("/", protectAdmin, getAllUsers);
router.get("/:id", protectAdmin, getUserById);
router.post("/", protectAdmin, createUser);
router.patch("/:id", protectAdmin, updateUser);
router.delete("/:id", protectAdmin, deleteUser);
router.delete("/:id/hard", protectAdmin, hardDeleteUser);

export default router;
