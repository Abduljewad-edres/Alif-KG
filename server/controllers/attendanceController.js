import Attendance from '../models/Attendance.js';
import ClassModel from '../models/Class.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Parent from '../models/Parent.js';
import { logActivity } from '../utils/activityLogger.js';
import { notifyUsers } from '../utils/notifier.js';
import {
  formatEthiopianDate,
  getEthiopianMonthRangeUTC,
} from '../utils/ethiopianCalendar.js';

function normalizeDateUTC(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export async function submitAttendance(req, res, next) {
  try {
    const { classId, date, records, studentId, status, remarks } = req.body;
    const normalizedDate = normalizeDateUTC(date || new Date());
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Valid attendance date is required' });
    }

    let teacherProfile = null;
    if (req.user.role === 'teacher') {
      teacherProfile = await Teacher.findOne({ userId: req.user._id });
      if (!teacherProfile) {
        return res.status(404).json({ message: 'Teacher profile not found' });
      }
      if (classId && !teacherProfile.assignedClasses.some((c) => String(c) === String(classId))) {
        return res.status(403).json({ message: 'Access denied: you are not assigned to this class' });
      }
    } else {
      // Admin can submit attendance; pick class teacher or fallback to a placeholder teacher doc if any
      const cls = classId ? await ClassModel.findById(classId) : null;
      if (cls?.teacherIds?.length) {
        teacherProfile = { _id: cls.teacherIds[0] };
      } else {
        const anyTeacher = await Teacher.findOne();
        teacherProfile = anyTeacher || { _id: req.user._id };
      }
    }

    const items = Array.isArray(records)
      ? records
      : studentId
      ? [{ studentId, status, remarks }]
      : [];

    if (items.length === 0) {
      return res.status(400).json({ message: 'At least one attendance record is required' });
    }

    const createdRecords = [];
    const errors = [];

    for (const item of items) {
      if (!item.studentId || !item.status) {
        errors.push({ studentId: item.studentId, message: 'studentId and status are required' });
        continue;
      }

      const student = await Student.findById(item.studentId);
      if (!student) {
        errors.push({ studentId: item.studentId, message: 'Student not found' });
        continue;
      }

      const effectiveClassId = classId || student.classId;
      if (!effectiveClassId) {
        errors.push({ studentId: item.studentId, message: 'Student is not assigned to a class' });
        continue;
      }

      if (req.user.role === 'teacher') {
        const isAssigned = teacherProfile.assignedClasses.some(
          (c) => String(c) === String(effectiveClassId)
        );
        if (!isAssigned || String(student.classId) !== String(effectiveClassId)) {
          return res.status(403).json({ message: 'Access denied: student/class not assigned to you' });
        }
      }

      const existing = await Attendance.findOne({
        studentId: student._id,
        date: normalizedDate,
      });

      if (existing) {
        errors.push({
          studentId: student._id,
          studentName: student.fullName,
          message: `Duplicate attendance rejected for ${student.fullName} on ${normalizedDate.toISOString().slice(0, 10)}`,
        });
        continue;
      }

      const doc = await Attendance.create({
        studentId: student._id,
        classId: effectiveClassId,
        teacherId: teacherProfile._id,
        date: normalizedDate,
        status: item.status,
        remarks: item.remarks || '',
      });
      createdRecords.push(doc);

      if (student.parentIds?.length > 0 && ['Absent', 'Late', 'Permission'].includes(item.status)) {
        const parents = await Parent.find({ _id: { $in: student.parentIds } });
        const userIds = parents.map((p) => p.userId);
        await notifyUsers(userIds, {
          title: 'Attendance Update',
          message: `${student.fullName} was marked ${item.status} on ${formatEthiopianDate(normalizedDate)}.`,
          type: 'attendance',
        });
      }
    }

    if (createdRecords.length === 0 && errors.length > 0) {
      return res.status(409).json({
        message: errors[0].message,
        errors,
      });
    }

    await logActivity({
      userId: req.user._id,
      action: 'SUBMIT_ATTENDANCE',
      entityType: 'Attendance',
      description: `Recorded attendance for ${createdRecords.length} student(s) on ${normalizedDate.toISOString().slice(0, 10)}`,
    });

    res.status(201).json({
      records: createdRecords,
      errors,
      message: `Recorded ${createdRecords.length} attendance entry(ies)`,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAttendance(req, res, next) {
  try {
    const { classId, studentId, date, startDate, endDate, status } = req.query;
    const filter = {};

    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (!teacher || teacher.assignedClasses.length === 0) {
        return res.json({ attendance: [] });
      }
      if (classId) {
        const allowed = teacher.assignedClasses.some((c) => String(c) === String(classId));
        if (!allowed) {
          return res.status(403).json({ message: 'Access denied to another teacher’s class' });
        }
        filter.classId = classId;
      } else {
        filter.classId = { $in: teacher.assignedClasses };
      }
    } else if (classId) {
      filter.classId = classId;
    }

    if (studentId) filter.studentId = studentId;
    if (status) filter.status = status;

    if (date) {
      const norm = normalizeDateUTC(date);
      if (norm) filter.date = norm;
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        const s = normalizeDateUTC(startDate);
        if (s) filter.date.$gte = s;
      }
      if (endDate) {
        const e = normalizeDateUTC(endDate);
        if (e) filter.date.$lte = e;
      }
    }

    const attendance = await Attendance.find(filter)
      .populate('studentId', 'studentId fullName gender photo')
      .populate('classId', 'classId className classLevel')
      .sort({ date: -1, createdAt: -1 });

    res.json({ attendance });
  } catch (err) {
    next(err);
  }
}

export async function updateAttendance(req, res, next) {
  try {
    const record = await Attendance.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      const isAssigned =
        teacher && teacher.assignedClasses.some((c) => String(c) === String(record.classId));
      if (!isAssigned) {
        return res.status(403).json({ message: 'Access denied: class not assigned to you' });
      }
      // Permitted editing window: 7 days from attendance date
      const diffDays = (Date.now() - new Date(record.date).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays > 7) {
        return res.status(403).json({
          message: 'Editing period expired. Please request administrator authorization.',
        });
      }
    }

    if (req.body.status !== undefined) record.status = req.body.status;
    if (req.body.remarks !== undefined) record.remarks = req.body.remarks;
    await record.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_ATTENDANCE',
      entityType: 'Attendance',
      entityId: record._id,
      description: `Updated attendance record to ${record.status}`,
    });

    const populated = await Attendance.findById(record._id)
      .populate('studentId', 'studentId fullName')
      .populate('classId', 'classId className');

    res.json({ attendance: populated });
  } catch (err) {
    next(err);
  }
}

export async function getParentAttendance(req, res, next) {
  try {
    const parent = await Parent.findOne({ userId: req.user._id });
    if (!parent) {
      return res.status(404).json({ message: 'Parent profile not found' });
    }

    const { studentId, month, year } = req.query;
    let targetStudentIds = parent.children.map(String);

    if (studentId) {
      if (!targetStudentIds.includes(String(studentId))) {
        return res.status(403).json({ message: 'Access denied: not your registered child' });
      }
      targetStudentIds = [String(studentId)];
    }

    const filter = { studentId: { $in: targetStudentIds } };

    if (month && year) {
      const { start, end } = getEthiopianMonthRangeUTC(year, month);
      filter.date = { $gte: start, $lte: end };
    }

    const records = await Attendance.find(filter)
      .populate('studentId', 'studentId fullName photo')
      .populate('classId', 'classId className classLevel')
      .sort({ date: -1 });

    const summary = records.reduce(
      (acc, r) => {
        acc.total += 1;
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { total: 0, Present: 0, Absent: 0, Late: 0, Permission: 0 }
    );

    res.json({ attendance: records, summary });
  } catch (err) {
    next(err);
  }
}
