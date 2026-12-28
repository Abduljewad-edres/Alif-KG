import express from 'express';
import {
  getPublicContactInfo,
  updatePublicContactInfo,
} from '../controllers/settingsController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/contact', getPublicContactInfo);
router.put('/contact', protect, authorize('admin'), updatePublicContactInfo);

export default router;
