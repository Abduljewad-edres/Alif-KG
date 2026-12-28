import express from 'express';
import { getFeeSettings, updateFeeSettings } from '../controllers/feeController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', authorize('admin', 'parent', 'teacher'), getFeeSettings);
router.put('/', authorize('admin'), updateFeeSettings);

export default router;
