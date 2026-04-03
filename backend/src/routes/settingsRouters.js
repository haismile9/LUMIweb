import express from 'express';
import {
    getAllSettings,
    getSettingByKey,
} from '../controllers/settingsControllers.js';

const router = express.Router();

// Public route - get all settings
router.get('/', getAllSettings);
router.get('/:key', getSettingByKey);

export default router;
