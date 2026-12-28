import express from 'express';
import {
  createClass,
  listClasses,
  updateClass,
  assignClassMembers,
} from '../controllers/classController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/', authorize('admin'), createClass);
router.get('/', authorize('admin', 'teacher'), listClasses);
router.put('/:id', authorize('admin'), updateClass);
router.put('/:id/assign', authorize('admin'), assignClassMembers);

export default router;
