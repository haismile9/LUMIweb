import express from 'express';
import {
    getPublishedPages,
    getPageByHandle,
} from '../controllers/pagesControllers.js';

const router = express.Router();

// Public routes
router.get('/', getPublishedPages); // GET /api/pages
router.get('/:handle', getPageByHandle); // GET /api/pages/about

export default router;
