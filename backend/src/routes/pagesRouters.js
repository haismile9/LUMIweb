import express from 'express';
import {
    getPageByHandle,
} from '../controllers/pagesControllers.js';

const router = express.Router();

// Public routes
router.get('/:handle', getPageByHandle); // GET /api/pages/about

export default router;
