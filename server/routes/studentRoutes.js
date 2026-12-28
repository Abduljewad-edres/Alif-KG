import express from 'express';
import {
  createStudent,
  listStudents,
  getStudent,
  updateStudent,
  archiveStudent,
} from '../controllers/studentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadPhoto } from '../middleware/upload.js';

const router = express.Router();

router.use(protect);
router.post('/', authorize('admin'), uploadPhoto.single('photo'), createStudent);
router.get('/', authorize('admin', 'teacher', 'parent'), listStudents);
router.get('/:id', authorize('admin', 'teacher', 'parent'), getStudent);
router.put('/:id', authorize('admin'), uploadPhoto.single('photo'), updateStudent);
router.delete('/:id', authorize('admin'), archiveStudent);

export default router;
