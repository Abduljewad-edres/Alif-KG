import express from 'express';
import {
  listGalleryImages,
  addGalleryImage,
  deleteGalleryImage,
} from '../controllers/galleryController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadGalleryImage } from '../middleware/upload.js';

const router = express.Router();

router.get('/', listGalleryImages);
router.post('/', protect, authorize('admin'), uploadGalleryImage.single('image'), addGalleryImage);
router.delete('/:id', protect, authorize('admin'), deleteGalleryImage);

export default router;
