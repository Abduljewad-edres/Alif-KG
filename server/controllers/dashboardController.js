import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Parent from '../models/Parent.js';
import ClassModel from '../models/Class.js';
import Attendance from '../models/Attendance.js';
import Invoice from '../models/Invoice.js';
import Payment from '../models/Payment.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { getCurrentEthiopianDate } from '../utils/ethiopianCalendar.js';

function getTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function getAdminDashboard(_req, res, next) {
  try {
    const today = getTodayUTC();
    const etNow = getCurrentEthiopianDate();
    const currentMonth = etNow.month;
    const currentYear = etNow.year;

    const [
      totalStudents,
      totalTeachers,
      totalParents,
      totalActiveClasses,
      todayAttendanceDocs,
      monthInvoices,
      pendingManualPayments,
      recentActivities,
      recentPayments,
    ] = await Promise.all([
      Student.countDocuments({ status: 'active' }),
      Teacher.countDocuments(),
      Parent.countDocuments(),
      ClassModel.countDocuments({ isActive: true }),
      Attendance.find({ date: today }),
      Invoice.find({ month: currentMonth, year: currentYear }),
      Payment.countDocuments({ status: 'Pending' }),
      ActivityLog.find()
        .populate('userId', 'fullName role')
        .sort({ createdAt: -1 })
        .limit(8),
      Payment.find()
        .populate('studentId', 'studentId fullName')
        .populate('invoiceId', 'invoiceNumber month year')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    const todayAttendance = todayAttendanceDocs.reduce(
      (acc, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        acc.total += 1;
        return acc;
      },
      { Present: 0, Absent: 0, Late: 0, Permission: 0, total: 0 }
    );

    const financials = monthInvoices.reduce(
      (acc, inv) => {
        acc.expectedFees += inv.totalAmount || 0;
        acc.confirmedPayments += inv.paidAmount || 0;
        acc.outstandingPayments += inv.balance || 0;
        return acc;
      },
      { expectedFees: 0, confirmedPayments: 0, outstandingPayments: 0 }
    );

    res.json({
      stats: {
        totalStudents,
        totalTeachers,
        totalParents,
        totalActiveClasses,
        pendingManualPayments,
        todayAttendance,
        financials,
        currentMonth,
        currentYear,
      },
      recentActivities,
      recentPayments,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTeacherDashboard(req, res, next) {
  try {
    const teacher = await Teacher.findOne({ userId: req.user._id }).populate('userId', 'fullName email phone');
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher profile not found' });
    }

    const classes = await ClassModel.find({
      _id: { $in: teacher.assignedClasses },
      isActive: true,
    }).populate('studentIds', 'studentId fullName status');

    const totalStudents = classes.reduce(
      (sum, c) => sum + (c.studentIds?.filter((s) => s.status === 'active').length || 0),
      0
    );

    const today = getTodayUTC();
    const classIds = classes.map((c) => c._id);

    const [todayDocs, recentRecords, allRecent30] = await Promise.all([
      Attendance.find({ classId: { $in: classIds }, date: today }),
      Attendance.find({ classId: { $in: classIds } })
        .populate('studentId', 'studentId fullName')
        .populate('classId', 'className')
        .sort({ date: -1, createdAt: -1 })
        .limit(10),
      Attendance.find({
        classId: { $in: classIds },
        date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      }),
    ]);

    const todaySummary = todayDocs.reduce(
      (acc, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        acc.total += 1;
        return acc;
      },
      { Present: 0, Absent: 0, Late: 0, Permission: 0, total: 0 }
    );

    const monthlyStats = allRecent30.reduce(
      (acc, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        acc.total += 1;
        return acc;
      },
      { Present: 0, Absent: 0, Late: 0, Permission: 0, total: 0 }
    );

    res.json({
      teacher,
      classes,
      totalStudents,
      todaySummary,
      monthlyStats,
      recentRecords,
    });
  } catch (err) {
    next(err);
  }
}

export async function getParentDashboard(req, res, next) {
  try {
    const parent = await Parent.findOne({ userId: req.user._id })
      .populate('userId', 'fullName email phone')
      .populate({
        path: 'children',
        populate: {
          path: 'classId',
          populate: {
            path: 'teacherIds',
            populate: { path: 'userId', select: 'fullName email phone' },
          },
        },
      });

    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    const childIds = parent.children.map((c) => c._id);
    const etNow = getCurrentEthiopianDate();
    const currentMonth = etNow.month;
    const currentYear = etNow.year;

    const [invoices, recentAttendance, recentPayments, notifications] = await Promise.all([
      Invoice.find({ studentId: { $in: childIds } })
        .populate('studentId', 'studentId fullName')
        .sort({ year: -1, month: -1 }),
      Attendance.find({ studentId: { $in: childIds } })
        .populate('studentId', 'studentId fullName')
        .populate('classId', 'className')
        .sort({ date: -1 })
        .limit(10),
      Payment.find({ studentId: { $in: childIds } })
        .populate('studentId', 'studentId fullName')
        .populate('invoiceId', 'invoiceNumber month year')
        .sort({ createdAt: -1 })
        .limit(6),
      Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(8),
    ]);

    const currentMonthInvoices = invoices.filter(
      (i) => i.month === currentMonth && i.year === currentYear
    );
    const unpaidInvoices = invoices.filter((i) => i.status !== 'Paid');
    const unreadNotifications = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    res.json({
      parent,
      children: parent.children,
      currentMonthInvoices,
      unpaidInvoices,
      recentAttendance,
      recentPayments,
      notifications,
      unreadNotifications,
    });
  } catch (err) {
    next(err);
  }
}
