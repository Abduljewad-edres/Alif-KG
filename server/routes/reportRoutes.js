import express from 'express';
import { generateReport, getActivityLogs } from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/', generateReport);
router.get('/activity-logs', getActivityLogs);

export default router;
