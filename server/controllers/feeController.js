import FeeSetting from '../models/FeeSetting.js';
import { logActivity } from '../utils/activityLogger.js';

export async function getFeeSettings(_req, res, next) {
  try {
    let fee = await FeeSetting.findOne({ isActive: true }).populate('updatedBy', 'fullName email');
    if (!fee) {
      fee = await FeeSetting.create({
        feeName: 'Monthly Tuition Fee',
        amount: 2500,
        currency: 'ETB',
        isActive: true,
        history: [{ previousAmount: 0, newAmount: 2500, note: 'Initial standard monthly fee' }],
      });
    }
    res.json({ fee });
  } catch (err) {
    next(err);
  }
}

export async function updateFeeSettings(req, res, next) {
  try {
    const { amount, feeName, effectiveFrom, note } = req.body;
    const numericAmount = Number(amount);

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Monthly fee amount must be a positive number' });
    }

    let fee = await FeeSetting.findOne({ isActive: true });
    if (!fee) {
      fee = new FeeSetting({
        feeName: feeName || 'Monthly Tuition Fee',
        amount: numericAmount,
        currency: 'ETB',
        isActive: true,
        history: [],
      });
    }

    const previousAmount = fee.amount;
    if (feeName) fee.feeName = feeName.trim();
    fee.amount = numericAmount;
    fee.effectiveFrom = effectiveFrom ? new Date(effectiveFrom) : new Date();
    fee.updatedBy = req.user._id;
    fee.updatedAt = new Date();
    fee.history.unshift({
      previousAmount,
      newAmount: numericAmount,
      effectiveFrom: fee.effectiveFrom,
      updatedBy: req.user._id,
      updatedAt: new Date(),
      note: note || `Updated from ${previousAmount} ETB to ${numericAmount} ETB`,
    });

    await fee.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_FEE',
      entityType: 'FeeSetting',
      entityId: fee._id,
      description: `Updated standard monthly fee from ${previousAmount} ETB to ${numericAmount} ETB`,
    });

    res.json({
      fee,
      message: 'Standard monthly fee updated. Previously issued invoices remain unchanged.',
    });
  } catch (err) {
    next(err);
  }
}
