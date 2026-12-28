import express from 'express';
import {
  createParent,
  listParents,
  getParent,
  updateParent,
  deactivateParent,
} from '../controllers/parentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));
router.post('/', createParent);
router.get('/', listParents);
router.get('/:id', getParent);
router.put('/:id', updateParent);
router.delete('/:id', deactivateParent);

export default router;
