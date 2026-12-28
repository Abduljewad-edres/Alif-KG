import Invoice from '../models/Invoice.js';
import Student from '../models/Student.js';
import Parent from '../models/Parent.js';
import FeeSetting from '../models/FeeSetting.js';
import { getNextSequence } from '../models/Counter.js';
import { logActivity } from '../utils/activityLogger.js';
import { notifyUsers } from '../utils/notifier.js';
import {
  getCurrentEthiopianDate,
  ethiopianToGregorian,
  formatEthiopianMonthYear,
  getDaysInEthiopianMonth,
} from '../utils/ethiopianCalendar.js';

export async function generateInvoices(req, res, next) {
  try {
    const etNow = getCurrentEthiopianDate();
    const month = Number(req.body.month || etNow.month);
    const year = Number(req.body.year || etNow.year);
    const defaultDueDay = Math.min(10, getDaysInEthiopianMonth(year, month));
    const dueDate = req.body.dueDate
      ? new Date(req.body.dueDate)
      : ethiopianToGregorian(year, month, defaultDueDay);

    if (month < 1 || month > 13 || year < 2000) {
      return res.status(400).json({ message: 'Valid Ethiopian month (1-13) and year are required' });
    }

    const feeSetting = await FeeSetting.findOne({ isActive: true });
    if (!feeSetting || feeSetting.amount <= 0) {
      return res.status(400).json({ message: 'Please configure a standard monthly tuition fee first' });
    }

    const studentFilter = { status: 'active' };
    if (Array.isArray(req.body.studentIds) && req.body.studentIds.length > 0) {
      studentFilter._id = { $in: req.body.studentIds };
    }

    const students = await Student.find(studentFilter);
    if (students.length === 0) {
      return res.status(404).json({ message: 'No eligible active students found' });
    }

    const created = [];
    const skipped = [];

    for (const student of students) {
      const existing = await Invoice.findOne({
        studentId: student._id,
        month,
        year,
      });

      if (existing) {
        skipped.push({ studentId: student._id, fullName: student.fullName, reason: 'Invoice already exists' });
        continue;
      }

      const seq = await getNextSequence(`invoice-${year}${String(month).padStart(2, '0')}`, '', 4);
      const invoiceNumber = `INV-${year}${String(month).padStart(2, '0')}-${seq}`;
      const primaryParentId = student.parentIds?.length > 0 ? student.parentIds[0] : null;

      const invoice = await Invoice.create({
        invoiceNumber,
        studentId: student._id,
        parentId: primaryParentId,
        month,
        year,
        totalAmount: feeSetting.amount,
        paidAmount: 0,
        balance: feeSetting.amount,
        status: 'Unpaid',
        dueDate,
      });

      created.push(invoice);

      if (student.parentIds?.length > 0) {
        const parents = await Parent.find({ _id: { $in: student.parentIds } });
        const userIds = parents.map((p) => p.userId);
        await notifyUsers(userIds, {
          title: 'New Monthly Tuition Invoice',
          message: `Invoice ${invoice.invoiceNumber} (${feeSetting.amount} ETB) for ${student.fullName} (${formatEthiopianMonthYear(month, year)}) is now due.`,
          type: 'invoice',
        });
      }
    }

    await logActivity({
      userId: req.user._id,
      action: 'GENERATE_INVOICES',
      entityType: 'Invoice',
      description: `Generated ${created.length} invoice(s) for ${month}/${year} at ${feeSetting.amount} ETB`,
    });

    res.status(201).json({
      createdCount: created.length,
      skippedCount: skipped.length,
      invoices: created,
      skipped,
      message: `Generated ${created.length} invoice(s) (${skipped.length} skipped as already issued)`,
    });
  } catch (err) {
    next(err);
  }
}

export async function listInvoices(req, res, next) {
  try {
    const { month, year, status, studentId, search } = req.query;
    const filter = {};

    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);
    if (status) filter.status = status;
    if (studentId) filter.studentId = studentId;

    let invoices = await Invoice.find(filter)
      .populate({
        path: 'studentId',
        select: 'studentId fullName classId parentIds status',
        populate: { path: 'classId', select: 'className classLevel' },
      })
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .sort({ year: -1, month: -1, createdAt: -1 });

    if (search) {
      const q = search.toLowerCase().trim();
      invoices = invoices.filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.studentId?.fullName?.toLowerCase().includes(q) ||
          inv.studentId?.studentId?.toLowerCase().includes(q)
      );
    }

    res.json({ invoices });
  } catch (err) {
    next(err);
  }
}

export async function getParentInvoices(req, res, next) {
  try {
    const parent = await Parent.findOne({ userId: req.user._id });
    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    const filter = { studentId: { $in: parent.children } };
    if (req.query.studentId) {
      const allowed = parent.children.some((c) => String(c) === String(req.query.studentId));
      if (!allowed) {
        return res.status(403).json({ message: 'Access denied: not your registered child' });
      }
      filter.studentId = req.query.studentId;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const invoices = await Invoice.find(filter)
      .populate({
        path: 'studentId',
        select: 'studentId fullName classId',
        populate: { path: 'classId', select: 'className classLevel' },
      })
      .sort({ year: -1, month: -1, createdAt: -1 });

    res.json({ invoices });
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceById(req, res, next) {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate({
        path: 'studentId',
        populate: { path: 'classId', select: 'className classLevel' },
      })
      .populate({
        path: 'parentId',
        populate: { path: 'userId', select: 'fullName email phone' },
      });

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ userId: req.user._id });
      const ownsChild =
        parent && parent.children.some((c) => String(c) === String(invoice.studentId._id));
      if (!ownsChild) {
        return res.status(403).json({ message: 'Access denied to this invoice' });
      }
    }

    res.json({ invoice });
  } catch (err) {
    next(err);
  }
}
