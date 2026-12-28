import Payment from '../models/Payment.js';
import Invoice from '../models/Invoice.js';
import Parent from '../models/Parent.js';
import Student from '../models/Student.js';
import User from '../models/User.js';
import { getNextSequence } from '../models/Counter.js';
import { logActivity } from '../utils/activityLogger.js';
import { notifyUsers } from '../utils/notifier.js';
import { formatEthiopianMonthYear } from '../utils/ethiopianCalendar.js';
import {
  initiateGatewayCheckout,
  verifyWebhookSignature,
} from '../services/paymentGateway.js';

async function getAdminUserIds() {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  return admins.map((a) => a._id);
}

async function generateUniqueReceiptNumber() {
  const now = new Date();
  const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const seq = await getNextSequence(`receipt-${ym}`, '', 4);
  return `RCP-${ym}-${seq}`;
}

export async function initiateOnlinePayment(req, res, next) {
  try {
    const { invoiceId, provider, amount, transactionReference } = req.body;
    if (!invoiceId || !provider) {
      return res.status(400).json({ message: 'Invoice and payment provider are required' });
    }

    if (!['Telebirr', 'CBE Birr'].includes(provider)) {
      return res.status(400).json({ message: 'Online provider must be Telebirr or CBE Birr' });
    }

    const parent = await Parent.findOne({ userId: req.user._id });
    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    const invoice = await Invoice.findById(invoiceId).populate('studentId', 'fullName studentId');
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const ownsChild = parent.children.some(
      (c) => String(c) === String(invoice.studentId._id)
    );
    if (!ownsChild) {
      return res.status(403).json({ message: 'Access denied: invoice does not belong to your child' });
    }

    if (invoice.status === 'Paid' || invoice.balance <= 0) {
      return res.status(400).json({ message: 'This invoice has already been paid' });
    }

    // Full-payment-only policy
    if (amount !== undefined && Number(amount) !== Number(invoice.balance)) {
      return res.status(400).json({
        message: `Partial or over-payments are not allowed. Exact full balance of ${invoice.balance} ETB is required.`,
      });
    }

    const existingPending = await Payment.findOne({
      invoiceId: invoice._id,
      status: 'Pending',
    });
    if (existingPending) {
      return res.status(409).json({
        message: 'A pending payment already exists for this invoice. Resolve it before starting a new attempt.',
      });
    }

    const cleanRef = transactionReference ? String(transactionReference).trim() : '';
    if (cleanRef) {
      const dupRef = await Payment.findOne({
        transactionReference: cleanRef,
        status: { $in: ['Pending', 'Paid'] },
      });
      if (dupRef) {
        return res.status(409).json({
          message: 'This transaction reference has already been submitted',
        });
      }
    }

    const paymentId = await getNextSequence('payment', 'PAY', 5);
    const paymentProof = req.file
      ? `/uploads/proofs/${req.file.filename}`
      : req.body.paymentProof || '';

    const session = await initiateGatewayCheckout({
      provider,
      paymentId,
      invoiceNumber: invoice.invoiceNumber,
      amount: invoice.balance,
      studentName: invoice.studentId.fullName,
    });

    const effectiveRef = cleanRef || session.transactionReference;

    const payment = await Payment.create({
      paymentId,
      invoiceId: invoice._id,
      studentId: invoice.studentId._id,
      parentId: parent._id,
      amount: invoice.balance,
      method: 'Online',
      provider,
      transactionReference: effectiveRef,
      paymentProof,
      status: 'Pending',
      paymentDate: new Date(),
    });

    invoice.status = 'Pending';
    await invoice.save();

    await logActivity({
      userId: req.user._id,
      action: paymentProof ? 'SUBMIT_ONLINE_RECEIPT' : 'INITIATE_ONLINE_PAYMENT',
      entityType: 'Payment',
      entityId: payment._id,
      description: `${paymentProof ? 'Uploaded receipt for' : 'Initiated'} ${provider} payment ${payment.paymentId} for invoice ${invoice.invoiceNumber} (${invoice.balance} ETB)`,
    });

    if (paymentProof) {
      const adminIds = await getAdminUserIds();
      await notifyUsers(adminIds, {
        title: 'Online Payment Receipt Uploaded',
        message: `${req.user.fullName} uploaded a ${provider} payment receipt (${payment.paymentId}) of ${payment.amount} ETB for ${invoice.studentId.fullName} (${invoice.invoiceNumber}).`,
        type: 'payment',
      });

      await notifyUsers([req.user._id], {
        title: 'Online Payment Receipt Submitted',
        message: `Your ${provider} payment receipt (${payment.paymentId}) for ${invoice.invoiceNumber} was sent to administration for approval.`,
        type: 'payment',
      });
    }

    res.status(201).json({
      payment,
      checkout: session,
      message: paymentProof
        ? 'Online payment receipt uploaded and awaiting administrator verification.'
        : 'Online payment initiated. Complete payment through provider gateway.',
    });
  } catch (err) {
    next(err);
  }
}

export async function handlePaymentWebhook(req, res, next) {
  try {
    const {
      provider,
      paymentId,
      transactionReference,
      amount,
      status,
      signature,
    } = req.body;

    if (!provider || !paymentId || !transactionReference || !status || !signature) {
      return res.status(400).json({ message: 'Incomplete webhook payload' });
    }

    const isValid = verifyWebhookSignature({
      provider,
      paymentId,
      transactionReference,
      amount,
      status,
      signature,
    });

    if (!isValid) {
      return res.status(401).json({ message: 'Invalid payment gateway signature' });
    }

    const payment = await Payment.findOne({ paymentId });
    if (!payment) {
      return res.status(404).json({ message: 'Payment transaction not found' });
    }

    // Idempotent handling: duplicate callbacks do not create duplicate transactions or alter paid records
    if (payment.status === 'Paid' || payment.status === 'Failed') {
      return res.status(200).json({
        idempotent: true,
        message: 'Callback already processed',
        payment,
      });
    }

    if (payment.transactionReference !== transactionReference || payment.provider !== provider) {
      return res.status(400).json({ message: 'Transaction reference or provider mismatch' });
    }

    const invoice = await Invoice.findById(payment.invoiceId);
    if (!invoice) {
      return res.status(404).json({ message: 'Associated invoice not found' });
    }

    if (Number(amount) !== Number(payment.amount) || Number(amount) !== Number(invoice.balance)) {
      return res.status(400).json({ message: 'Payment amount mismatch against invoice balance' });
    }

    const student = await Student.findById(payment.studentId);
    const parent = payment.parentId ? await Parent.findById(payment.parentId) : null;

    if (status === 'Paid') {
      const receiptNumber = await generateUniqueReceiptNumber();
      payment.status = 'Paid';
      payment.paidAt = new Date();
      payment.verifiedAt = new Date();
      payment.receiptNumber = receiptNumber;
      await payment.save();

      invoice.paidAmount = invoice.totalAmount;
      invoice.balance = 0;
      invoice.status = 'Paid';
      await invoice.save();

      if (parent?.userId) {
        await notifyUsers([parent.userId], {
          title: 'Payment Confirmed',
          message: `Your ${provider} payment of ${payment.amount} ETB for ${student?.fullName || 'student'} (${invoice.invoiceNumber}) is confirmed. Receipt: ${receiptNumber}.`,
          type: 'payment',
        });
      }

      const adminIds = await getAdminUserIds();
      await notifyUsers(adminIds, {
        title: 'Online Payment Received',
        message: `${provider} payment ${payment.paymentId} (${payment.amount} ETB) confirmed for ${invoice.invoiceNumber}.`,
        type: 'payment',
      });

      return res.json({ message: 'Online payment verified and confirmed', payment, invoice });
    }

    if (status === 'Failed') {
      payment.status = 'Failed';
      await payment.save();

      invoice.status = 'Unpaid';
      await invoice.save();

      if (parent?.userId) {
        await notifyUsers([parent.userId], {
          title: 'Online Payment Failed',
          message: `Your ${provider} payment attempt for ${invoice.invoiceNumber} failed. Please try again.`,
          type: 'payment',
        });
      }

      return res.json({ message: 'Online payment marked as failed', payment, invoice });
    }

    return res.status(400).json({ message: 'Unsupported callback status' });
  } catch (err) {
    next(err);
  }
}

export async function submitManualPayment(req, res, next) {
  try {
    const {
      invoiceId,
      amount,
      provider,
      transactionReference,
      paymentDate,
    } = req.body;

    if (!invoiceId || amount === undefined || !provider) {
      return res.status(400).json({ message: 'Invoice, amount, and payment method are required' });
    }

    const parent = await Parent.findOne({ userId: req.user._id });
    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    const invoice = await Invoice.findById(invoiceId).populate('studentId', 'fullName studentId');
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const ownsChild = parent.children.some(
      (c) => String(c) === String(invoice.studentId._id)
    );
    if (!ownsChild) {
      return res.status(403).json({ message: 'Access denied: invoice does not belong to your child' });
    }

    if (invoice.status === 'Paid' || invoice.balance <= 0) {
      return res.status(400).json({ message: 'This invoice has already been paid' });
    }

    // Full-payment-only enforcement
    if (Number(amount) !== Number(invoice.balance)) {
      return res.status(400).json({
        message: `Partial or over-payments are not allowed. Exact full balance of ${invoice.balance} ETB is required.`,
      });
    }

    const existingPending = await Payment.findOne({
      invoiceId: invoice._id,
      status: 'Pending',
    });
    if (existingPending) {
      return res.status(409).json({
        message: 'A pending payment submission already exists for this invoice.',
      });
    }

    if (transactionReference) {
      const dupRef = await Payment.findOne({
        transactionReference: transactionReference.trim(),
        status: { $in: ['Pending', 'Paid'] },
      });
      if (dupRef) {
        return res.status(409).json({
          message: 'This transaction reference has already been submitted',
        });
      }
    }

    const paymentId = await getNextSequence('payment', 'PAY', 5);
    const paymentProof = req.file ? `/uploads/proofs/${req.file.filename}` : req.body.paymentProof || '';

    const payment = await Payment.create({
      paymentId,
      invoiceId: invoice._id,
      studentId: invoice.studentId._id,
      parentId: parent._id,
      amount: Number(amount),
      method: 'Manual',
      provider: provider.trim(),
      transactionReference: transactionReference ? transactionReference.trim() : undefined,
      paymentProof,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      status: 'Pending',
    });

    invoice.status = 'Pending';
    await invoice.save();

    await logActivity({
      userId: req.user._id,
      action: 'SUBMIT_MANUAL_PAYMENT',
      entityType: 'Payment',
      entityId: payment._id,
      description: `Parent submitted manual payment ${payment.paymentId} (${payment.amount} ETB via ${payment.provider}) for ${invoice.invoiceNumber}`,
    });

    const adminIds = await getAdminUserIds();
    await notifyUsers(adminIds, {
      title: 'Manual Payment Submitted',
      message: `${req.user.fullName} submitted a ${payment.provider} payment of ${payment.amount} ETB for ${invoice.studentId.fullName} (${invoice.invoiceNumber}).`,
      type: 'payment',
    });

    await notifyUsers([req.user._id], {
      title: 'Manual Payment Submitted',
      message: `Your manual payment (${payment.paymentId}) of ${payment.amount} ETB is pending administrator verification.`,
      type: 'payment',
    });

    res.status(201).json({
      payment,
      message: 'Manual payment submitted and awaiting administrator verification.',
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyManualPayment(req, res, next) {
  try {
    const { action, rejectionReason } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be either approve or reject' });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found' });
    }

    if (payment.status !== 'Pending') {
      return res.status(400).json({ message: `Payment is already ${payment.status}` });
    }

    const invoice = await Invoice.findById(payment.invoiceId);
    if (!invoice) {
      return res.status(404).json({ message: 'Associated invoice not found' });
    }

    const student = await Student.findById(payment.studentId);
    const parent = payment.parentId ? await Parent.findById(payment.parentId) : null;

    if (action === 'approve') {
      if (invoice.status === 'Paid' || invoice.balance <= 0) {
        return res.status(400).json({ message: 'Invoice is already settled' });
      }
      if (Number(payment.amount) !== Number(invoice.balance)) {
        return res.status(400).json({ message: 'Payment amount does not match invoice balance' });
      }

      const receiptNumber = await generateUniqueReceiptNumber();
      payment.status = 'Paid';
      payment.verifiedBy = req.user._id;
      payment.verifiedAt = new Date();
      payment.paidAt = payment.paymentDate || new Date();
      payment.receiptNumber = receiptNumber;
      await payment.save();

      invoice.paidAmount = invoice.totalAmount;
      invoice.balance = 0;
      invoice.status = 'Paid';
      await invoice.save();

      await logActivity({
        userId: req.user._id,
        action: 'APPROVE_PAYMENT',
        entityType: 'Payment',
        entityId: payment._id,
        description: `Approved ${payment.method.toLowerCase()} payment ${payment.paymentId} (${payment.amount} ETB via ${payment.provider}) for ${invoice.invoiceNumber}. Receipt: ${receiptNumber}`,
      });

      if (parent?.userId) {
        await notifyUsers([parent.userId], {
          title: 'Paid Receipt Sent by Admin',
          message: `Your ${payment.provider} payment of ${payment.amount} ETB for ${student?.fullName || 'student'} (${invoice.invoiceNumber}) was approved by administration. Paid Receipt: ${receiptNumber}.`,
          type: 'payment',
        });
      }

      return res.json({
        message: `${payment.method} payment approved and paid receipt (${receiptNumber}) sent to parent.`,
        payment,
        invoice,
      });
    }

    // Reject flow
    payment.status = 'Rejected';
    payment.rejectionReason = rejectionReason || 'Verification rejected by administrator';
    payment.verifiedBy = req.user._id;
    payment.verifiedAt = new Date();
    await payment.save();

    invoice.status = 'Unpaid';
    await invoice.save();

    await logActivity({
      userId: req.user._id,
      action: 'REJECT_PAYMENT',
      entityType: 'Payment',
      entityId: payment._id,
      description: `Rejected ${payment.method.toLowerCase()} payment ${payment.paymentId} for ${invoice.invoiceNumber}: ${payment.rejectionReason}`,
    });

    if (parent?.userId) {
      await notifyUsers([parent.userId], {
        title: `${payment.method} Payment Rejected`,
        message: `Your ${payment.provider} payment submission (${payment.paymentId}) for ${invoice.invoiceNumber} was rejected: ${payment.rejectionReason}.`,
        type: 'payment',
      });
    }

    return res.json({ message: `${payment.method} payment rejected`, payment, invoice });
  } catch (err) {
    next(err);
  }
}

export async function refundPayment(req, res, next) {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    if (payment.status !== 'Paid') {
      return res.status(400).json({ message: 'Only confirmed Paid payments can be refunded' });
    }

    const invoice = await Invoice.findById(payment.invoiceId);
    payment.status = 'Refunded';
    payment.refundedAt = new Date();
    payment.refundReason = req.body.reason || 'Refunded by administrator';
    await payment.save();

    if (invoice) {
      invoice.paidAmount = 0;
      invoice.balance = invoice.totalAmount;
      invoice.status = 'Unpaid';
      await invoice.save();
    }

    await logActivity({
      userId: req.user._id,
      action: 'REFUND_PAYMENT',
      entityType: 'Payment',
      entityId: payment._id,
      description: `Refunded payment ${payment.paymentId} (${payment.amount} ETB)`,
    });

    res.json({ message: 'Payment marked as refunded', payment, invoice });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentHistory(req, res, next) {
  try {
    const { status, method, provider, studentId } = req.query;
    const filter = {};

    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ userId: req.user._id });
      if (!parent) return res.status(404).json({ message: 'Parent profile not found' });

      if (studentId) {
        const ownsChild = parent.children.some((c) => String(c) === String(studentId));
        if (!ownsChild) {
          return res.status(403).json({ message: 'Access denied to another parent’s child payments' });
        }
        filter.studentId = studentId;
      } else {
        filter.studentId = { $in: parent.children };
      }
    } else if (studentId) {
      filter.studentId = studentId;
    }

    if (status) filter.status = status;
    if (method) filter.method = method;
    if (provider) filter.provider = provider;

    const payments = await Payment.find(filter)
      .populate('invoiceId', 'invoiceNumber month year totalAmount status dueDate')
      .populate('studentId', 'studentId fullName classId')
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate('verifiedBy', 'fullName email')
      .sort({ createdAt: -1 });

    res.json({ payments });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentReceipt(req, res, next) {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('invoiceId', 'invoiceNumber month year totalAmount')
      .populate({
        path: 'studentId',
        select: 'studentId fullName classId',
        populate: { path: 'classId', select: 'className classLevel' },
      })
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate('verifiedBy', 'fullName');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ userId: req.user._id });
      const ownsChild =
        parent && parent.children.some((c) => String(c) === String(payment.studentId._id));
      if (!ownsChild) {
        return res.status(403).json({ message: 'Access denied to this receipt' });
      }
    }

    if (payment.status !== 'Paid') {
      return res.status(400).json({ message: 'Receipts are only available for confirmed Paid payments' });
    }

    const reqLang = req.headers['x-lang'] === 'am' ? 'am' : 'en';
    res.json({
      receipt: {
        kindergartenName: reqLang === 'am' ? 'አሊፍ ኪጂ አፀደ ሕፃናት' : 'ALIF KG Kindergarten',
        receiptNumber: payment.receiptNumber,
        paymentId: payment.paymentId,
        invoiceNumber: payment.invoiceId?.invoiceNumber,
        parentName: payment.parentId?.userId?.fullName || 'Parent / Guardian',
        parentPhone: payment.parentId?.userId?.phone || '',
        studentName: payment.studentId?.fullName,
        studentId: payment.studentId?.studentId,
        className: payment.studentId?.classId?.className || '',
        paymentMonth: payment.invoiceId
          ? formatEthiopianMonthYear(payment.invoiceId.month, payment.invoiceId.year, reqLang)
          : '',
        amountPaid: payment.amount,
        currency: 'ETB',
        paymentMethod: `${payment.method} (${payment.provider})`,
        transactionReference: payment.transactionReference || 'N/A',
        paymentDate: payment.paidAt || payment.paymentDate,
        verifiedAt: payment.verifiedAt,
        paymentProof: payment.paymentProof || '',
        status: payment.status,
        verifiedBy: payment.verifiedBy?.fullName || (payment.method === 'Online' ? 'Payment Gateway' : 'Admin'),
        sentByAdmin: Boolean(payment.verifiedBy),
      },
    });
  } catch (err) {
    next(err);
  }
}
