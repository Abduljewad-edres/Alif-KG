import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  paymentId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  invoiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice',
    required: true,
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Parent',
    default: null,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  method: {
    type: String,
    enum: ['Online', 'Manual'],
    required: true,
  },
  provider: {
    type: String,
    required: true,
    trim: true,
  },
  transactionReference: {
    type: String,
    trim: true,
    sparse: true,
    unique: true,
  },
  paymentProof: {
    type: String,
    default: '',
  },
  paymentDate: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Pending', 'Paid', 'Rejected', 'Failed', 'Refunded'],
    default: 'Pending',
  },
  rejectionReason: {
    type: String,
    default: '',
    trim: true,
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  verifiedAt: {
    type: Date,
    default: null,
  },
  paidAt: {
    type: Date,
    default: null,
  },
  receiptNumber: {
    type: String,
    sparse: true,
    unique: true,
  },
  refundedAt: {
    type: Date,
    default: null,
  },
  refundReason: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
