import express from "express";
import { protectAdmin } from "../../middlewares/auth.js";
import {
  moderateReview,
  getAllReviews,
  approveReviewPhoto,
  deleteReviewPhoto,
} from "../../controllers/admin/reviewsControllers.js";

const router = express.Router();

router.get("/", protectAdmin, getAllReviews);
router.patch("/:id/moderate", protectAdmin, moderateReview);
router.patch("/photos/:filename/approve", protectAdmin, approveReviewPhoto);
router.delete("/photos/:filename", protectAdmin, deleteReviewPhoto);

export default router;
