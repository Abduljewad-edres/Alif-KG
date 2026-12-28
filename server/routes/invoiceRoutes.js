import express from 'express';
import {
  generateInvoices,
  listInvoices,
  getInvoiceById,
} from '../controllers/invoiceController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/generate', authorize('admin'), generateInvoices);
router.get('/', authorize('admin'), listInvoices);
router.get('/:id', authorize('admin', 'parent'), getInvoiceById);

export default router;
