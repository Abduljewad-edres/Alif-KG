import express from 'express';
import {
  createTeacher,
  listTeachers,
  getTeacher,
  updateTeacher,
  deactivateTeacher,
} from '../controllers/teacherController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));
router.post('/', createTeacher);
router.get('/', listTeachers);
router.get('/:id', getTeacher);
router.put('/:id', updateTeacher);
router.delete('/:id', deactivateTeacher);

export default router;
