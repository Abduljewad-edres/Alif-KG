import express from 'express';
import {
  initiateOnlinePayment,
  handlePaymentWebhook,
  submitManualPayment,
  verifyManualPayment,
  refundPayment,
  getPaymentHistory,
  getPaymentReceipt,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadProof } from '../middleware/upload.js';

const router = express.Router();

// Gateway webhook endpoint (verified via HMAC signature)
router.post('/webhook', handlePaymentWebhook);

router.use(protect);
router.post('/online', authorize('parent'), uploadProof.single('paymentProof'), initiateOnlinePayment);
router.post('/manual', authorize('parent'), uploadProof.single('paymentProof'), submitManualPayment);
router.put('/:id/verify', authorize('admin'), verifyManualPayment);
router.put('/:id/refund', authorize('admin'), refundPayment);
router.get('/history', authorize('admin', 'parent'), getPaymentHistory);
router.get('/:id/receipt', authorize('admin', 'parent'), getPaymentReceipt);

export default router;
