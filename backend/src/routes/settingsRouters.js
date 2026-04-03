import express from 'express';
import {
    getAllSettings,
    getSettingByKey,
} from '../controllers/settingsControllers.js';
import {
    createSetting,
    updateSetting,
    deleteSetting,
    bulkUpdateSettings,
} from '../controllers/admin/settingsControllers.js';
import { protectAdmin } from '../middlewares/auth.js';

const router = express.Router();

// Public route - get all settings
router.get('/', getAllSettings);
router.get('/:key', getSettingByKey);

// Admin routes (Redis Session)
router.post('/', protectAdmin, createSetting);
router.put('/bulk', protectAdmin, bulkUpdateSettings);
router.put('/:key', protectAdmin, updateSetting);
router.delete('/:key', protectAdmin, deleteSetting);

export default router;
