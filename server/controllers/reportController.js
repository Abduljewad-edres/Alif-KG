import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import ClassModel from '../models/Class.js';
import Attendance from '../models/Attendance.js';
import Invoice from '../models/Invoice.js';
import Payment from '../models/Payment.js';
import ActivityLog from '../models/ActivityLog.js';
import {
  formatEthiopianDate,
  formatEthiopianMonthYear,
  getCurrentEthiopianDate,
  getEthiopianMonthRangeUTC,
} from '../utils/ethiopianCalendar.js';

export async function generateReport(req, res, next) {
  try {
    const { type, date, month, year, classId, status } = req.query;
    const etNow = getCurrentEthiopianDate();
    const targetMonth = Number(month || etNow.month);
    const targetYear = Number(year || etNow.year);

    switch (type) {
      case 'students-summary': {
        const students = await Student.find()
          .populate('classId', 'className classLevel')
          .sort({ createdAt: -1 });
        return res.json({
          title: 'Total Student Registration Report',
          summary: {
            total: students.length,
            active: students.filter((s) => s.status === 'active').length,
            archived: students.filter((s) => s.status === 'archived').length,
          },
          rows: students,
        });
      }

      case 'students-by-class': {
        const filter = { isActive: true };
        if (classId) filter._id = classId;
        const classes = await ClassModel.find(filter)
          .populate('studentIds', 'studentId fullName gender dateOfBirth status')
          .populate({ path: 'teacherIds', populate: { path: 'userId', select: 'fullName' } });
        return res.json({
          title: 'Student List by Class Report',
          rows: classes,
        });
      }

      case 'teachers-info': {
        const teachers = await Teacher.find()
          .populate('userId', 'fullName email phone isActive')
          .populate('assignedClasses', 'className classLevel');
        return res.json({
          title: 'Teacher Information Report',
          rows: teachers,
        });
      }

      case 'attendance-daily': {
        const d = date ? new Date(date) : new Date();
        const norm = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
        const filter = { date: norm };
        if (classId) filter.classId = classId;
        const records = await Attendance.find(filter)
          .populate('studentId', 'studentId fullName')
          .populate('classId', 'className classLevel');
        return res.json({
          title: `Daily Attendance Report (${formatEthiopianDate(norm)})`,
          rows: records,
        });
      }

      case 'attendance-monthly': {
        const { start, end } = getEthiopianMonthRangeUTC(targetYear, targetMonth);
        const filter = { date: { $gte: start, $lte: end } };
        if (classId) filter.classId = classId;
        const records = await Attendance.find(filter)
          .populate('studentId', 'studentId fullName')
          .populate('classId', 'className');
        const summary = records.reduce(
          (acc, r) => {
            acc[r.status] = (acc[r.status] || 0) + 1;
            acc.total += 1;
            return acc;
          },
          { Present: 0, Absent: 0, Late: 0, Permission: 0, total: 0 }
        );
        return res.json({
          title: `Monthly Attendance Report (${formatEthiopianMonthYear(targetMonth, targetYear)})`,
          summary,
          rows: records,
        });
      }

      case 'attendance-absences': {
        const { start, end } = getEthiopianMonthRangeUTC(targetYear, targetMonth);
        const filter = { status: 'Absent', date: { $gte: start, $lte: end } };
        if (classId) filter.classId = classId;
        const records = await Attendance.find(filter)
          .populate('studentId', 'studentId fullName')
          .populate('classId', 'className')
          .sort({ date: -1 });
        return res.json({
          title: `Student Absence Report (${formatEthiopianMonthYear(targetMonth, targetYear)})`,
          rows: records,
        });
      }

      case 'fees-collection': {
        const invoices = await Invoice.find({ month: targetMonth, year: targetYear })
          .populate('studentId', 'studentId fullName')
          .populate({ path: 'parentId', populate: { path: 'userId', select: 'fullName phone' } });
        const summary = invoices.reduce(
          (acc, inv) => {
            acc.expected += inv.totalAmount;
            acc.collected += inv.paidAmount;
            acc.outstanding += inv.balance;
            return acc;
          },
          { expected: 0, collected: 0, outstanding: 0 }
        );
        return res.json({
          title: `Monthly Fee Collection Report (${formatEthiopianMonthYear(targetMonth, targetYear)})`,
          summary,
          rows: invoices,
        });
      }

      case 'invoices-status': {
        const filter = { month: targetMonth, year: targetYear };
        if (status) filter.status = status;
        const invoices = await Invoice.find(filter)
          .populate('studentId', 'studentId fullName')
          .sort({ status: 1 });
        return res.json({
          title: `Paid & Unpaid Invoices Report (${formatEthiopianMonthYear(targetMonth, targetYear)})`,
          rows: invoices,
        });
      }

      case 'outstanding-balances': {
        const invoices = await Invoice.find({ status: { $ne: 'Paid' }, balance: { $gt: 0 } })
          .populate('studentId', 'studentId fullName')
          .populate({ path: 'parentId', populate: { path: 'userId', select: 'fullName phone email' } })
          .sort({ year: -1, month: -1 });
        const totalOutstanding = invoices.reduce((s, i) => s + i.balance, 0);
        return res.json({
          title: 'Outstanding Balance Report',
          summary: { totalOutstanding, count: invoices.length },
          rows: invoices,
        });
      }

      case 'manual-verification': {
        const payments = await Payment.find({ method: 'Manual' })
          .populate('studentId', 'studentId fullName')
          .populate('invoiceId', 'invoiceNumber month year')
          .populate('verifiedBy', 'fullName')
          .sort({ createdAt: -1 });
        return res.json({
          title: 'Manual Payment Verification Report',
          rows: payments,
        });
      }

      default:
        return res.status(400).json({ message: 'Unknown report type requested' });
    }
  } catch (err) {
    next(err);
  }
}

export async function getActivityLogs(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 200);
    const logs = await ActivityLog.find()
      .populate('userId', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}
