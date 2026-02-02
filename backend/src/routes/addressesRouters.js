import express from 'express';
import {
    getAddresses,
    getAddressById,
    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
} from '../controllers/addressesControllers.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router();

// All address routes require authentication
router.get('/', protect, getAddresses); // Get all addresses
router.post('/', protect, createAddress); // Create address
router.get('/:id', protect, getAddressById); // Get address by ID
router.put('/:id', protect, updateAddress); // Update address
router.delete('/:id', protect, deleteAddress); // Delete address
router.patch('/:id/default', protect, setDefaultAddress); // Set as default

export default router;
