import mongoose from 'mongoose';

const feeHistorySchema = new mongoose.Schema(
  {
    previousAmount: { type: Number },
    newAmount: { type: Number, required: true },
    effectiveFrom: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const feeSettingSchema = new mongoose.Schema({
  feeName: {
    type: String,
    default: 'Monthly Tuition Fee',
    trim: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'ETB',
  },
  effectiveFrom: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  history: [feeHistorySchema],
});

const FeeSetting = mongoose.model('FeeSetting', feeSettingSchema);
export default FeeSetting;
