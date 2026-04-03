import express from 'express';
import {
    getAllPages,
    getPageByHandle,
} from '../controllers/pagesControllers.js';
import {
    getPageById,
    createPage,
    updatePage,
    deletePage,
    publishPage,
    unpublishPage,
} from '../controllers/admin/pagesControllers.js';
import { protectAdmin } from '../middlewares/auth.js';

const router = express.Router();

// Public routes
router.get('/', getAllPages); // GET /api/pages
router.get('/id/:id', protectAdmin, getPageById); // GET /api/pages/id/abc123
router.get('/:handle', getPageByHandle); // GET /api/pages/about

// Admin routes (Redis Session)
router.post('/', protectAdmin, createPage);
router.put('/:id', protectAdmin, updatePage);
router.delete('/:id', protectAdmin, deletePage);
router.patch('/:id/publish', protectAdmin, publishPage);
router.patch('/:id/unpublish', protectAdmin, unpublishPage);

export default router;
