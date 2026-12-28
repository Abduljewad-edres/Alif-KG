import express from 'express';
import {
  submitAttendance,
  getAttendance,
  updateAttendance,
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/', authorize('admin', 'teacher'), submitAttendance);
router.get('/', authorize('admin', 'teacher'), getAttendance);
router.put('/:id', authorize('admin', 'teacher'), updateAttendance);

export default router;
