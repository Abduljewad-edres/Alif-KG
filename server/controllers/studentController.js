import Student from '../models/Student.js';
import ClassModel from '../models/Class.js';
import Parent from '../models/Parent.js';
import Teacher from '../models/Teacher.js';
import { getNextSequence } from '../models/Counter.js';
import { logActivity } from '../utils/activityLogger.js';

function parseArrayField(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [val].filter(Boolean);
    } catch {
      return val.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function parseEmergencyContact(body) {
  if (body.emergencyContact && typeof body.emergencyContact === 'object') {
    return body.emergencyContact;
  }
  if (typeof body.emergencyContact === 'string') {
    try {
      return JSON.parse(body.emergencyContact);
    } catch {
      return { name: body.emergencyContact, phone: '', relationship: '' };
    }
  }
  return {
    name: body.emergencyContactName || '',
    phone: body.emergencyContactPhone || '',
    relationship: body.emergencyContactRelationship || '',
  };
}

export async function createStudent(req, res, next) {
  try {
    const {
      fullName,
      gender,
      dateOfBirth,
      admissionDate,
      classId,
      medicalNotes,
      status,
    } = req.body;

    if (!fullName || !gender || !dateOfBirth) {
      return res.status(400).json({ message: 'Full name, gender, and date of birth are required' });
    }

    const parentIds = parseArrayField(req.body.parentIds);

    let targetClass = null;
    if (classId) {
      targetClass = await ClassModel.findById(classId);
      if (!targetClass) {
        return res.status(404).json({ message: 'Assigned class not found' });
      }
      if (targetClass.studentIds.length >= targetClass.capacity) {
        return res.status(400).json({ message: `Class ${targetClass.className} has reached maximum capacity` });
      }
    }

    const studentId = await getNextSequence('student', 'STD', 4);
    const photo = req.file ? `/uploads/photos/${req.file.filename}` : req.body.photo || '';

    const student = await Student.create({
      studentId,
      fullName: fullName.trim(),
      gender,
      dateOfBirth,
      admissionDate: admissionDate || Date.now(),
      photo,
      classId: classId || null,
      parentIds,
      medicalNotes: medicalNotes || '',
      emergencyContact: parseEmergencyContact(req.body),
      status: status || 'active',
    });

    if (targetClass) {
      await ClassModel.findByIdAndUpdate(targetClass._id, {
        $addToSet: { studentIds: student._id },
      });
    }

    if (parentIds.length > 0) {
      await Parent.updateMany(
        { _id: { $in: parentIds } },
        { $addToSet: { children: student._id } }
      );
    }

    await logActivity({
      userId: req.user._id,
      action: 'CREATE_STUDENT',
      entityType: 'Student',
      entityId: student._id,
      description: `Registered student ${student.fullName} (${student.studentId})`,
    });

    const populated = await Student.findById(student._id)
      .populate('classId', 'classId className classLevel academicYear')
      .populate({
        path: 'parentIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      });

    res.status(201).json({ student: populated });
  } catch (err) {
    next(err);
  }
}

export async function listStudents(req, res, next) {
  try {
    const { search, classId, status } = req.query;
    const filter = {};

    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (!teacher || teacher.assignedClasses.length === 0) {
        return res.json({ students: [] });
      }
      if (classId) {
        const hasClass = teacher.assignedClasses.some((c) => String(c) === String(classId));
        if (!hasClass) {
          return res.status(403).json({ message: 'Access denied to this class' });
        }
        filter.classId = classId;
      } else {
        filter.classId = { $in: teacher.assignedClasses };
      }
    } else if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ userId: req.user._id });
      if (!parent || parent.children.length === 0) {
        return res.json({ students: [] });
      }
      filter._id = { $in: parent.children };
    } else if (classId) {
      filter.classId = classId;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ fullName: regex }, { studentId: regex }];
    }

    const students = await Student.find(filter)
      .populate('classId', 'classId className classLevel academicYear')
      .populate({
        path: 'parentIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .sort({ createdAt: -1 });

    res.json({ students });
  } catch (err) {
    next(err);
  }
}

export async function getStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id)
      .populate({
        path: 'classId',
        populate: {
          path: 'teacherIds',
          populate: { path: 'userId', select: 'fullName email phone' },
        },
      })
      .populate({
        path: 'parentIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      const allowed =
        teacher &&
        student.classId &&
        teacher.assignedClasses.some((c) => String(c) === String(student.classId._id));
      if (!allowed) {
        return res.status(403).json({ message: 'Access denied: student is not in your assigned classes' });
      }
    } else if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ userId: req.user._id });
      const allowed =
        parent && parent.children.some((c) => String(c) === String(student._id));
      if (!allowed) {
        return res.status(403).json({ message: 'Access denied: not your registered child' });
      }
    }

    res.json({ student });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const oldClassId = student.classId ? String(student.classId) : null;
    const newClassId = req.body.classId !== undefined ? (req.body.classId || null) : oldClassId;

    if (newClassId && String(newClassId) !== oldClassId) {
      const targetClass = await ClassModel.findById(newClassId);
      if (!targetClass) {
        return res.status(404).json({ message: 'Target class not found' });
      }
      if (targetClass.studentIds.length >= targetClass.capacity) {
        return res.status(400).json({ message: `Class ${targetClass.className} has reached maximum capacity` });
      }
      if (oldClassId) {
        await ClassModel.findByIdAndUpdate(oldClassId, {
          $pull: { studentIds: student._id },
        });
      }
      await ClassModel.findByIdAndUpdate(newClassId, {
        $addToSet: { studentIds: student._id },
      });
    } else if (req.body.classId === '' || req.body.classId === null) {
      if (oldClassId) {
        await ClassModel.findByIdAndUpdate(oldClassId, {
          $pull: { studentIds: student._id },
        });
      }
    }

    if (req.body.parentIds !== undefined) {
      const newParentIds = parseArrayField(req.body.parentIds);
      const oldParentIds = student.parentIds.map(String);

      const removed = oldParentIds.filter((id) => !newParentIds.includes(id));
      const added = newParentIds.filter((id) => !oldParentIds.includes(id));

      if (removed.length > 0) {
        await Parent.updateMany(
          { _id: { $in: removed } },
          { $pull: { children: student._id } }
        );
      }
      if (added.length > 0) {
        await Parent.updateMany(
          { _id: { $in: added } },
          { $addToSet: { children: student._id } }
        );
      }
      student.parentIds = newParentIds;
    }

    if (req.body.fullName !== undefined) student.fullName = req.body.fullName.trim();
    if (req.body.gender !== undefined) student.gender = req.body.gender;
    if (req.body.dateOfBirth !== undefined) student.dateOfBirth = req.body.dateOfBirth;
    if (req.body.admissionDate !== undefined) student.admissionDate = req.body.admissionDate;
    if (req.body.medicalNotes !== undefined) student.medicalNotes = req.body.medicalNotes;
    if (req.body.status !== undefined) student.status = req.body.status;
    if (req.body.classId !== undefined) student.classId = req.body.classId || null;
    if (req.file) student.photo = `/uploads/photos/${req.file.filename}`;
    else if (req.body.photo !== undefined) student.photo = req.body.photo;

    if (
      req.body.emergencyContact !== undefined ||
      req.body.emergencyContactName !== undefined ||
      req.body.emergencyContactPhone !== undefined
    ) {
      student.emergencyContact = parseEmergencyContact(req.body);
    }

    await student.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_STUDENT',
      entityType: 'Student',
      entityId: student._id,
      description: `Updated student ${student.fullName} (${student.studentId})`,
    });

    const populated = await Student.findById(student._id)
      .populate('classId', 'classId className classLevel academicYear')
      .populate({
        path: 'parentIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      });

    res.json({ student: populated });
  } catch (err) {
    next(err);
  }
}

export async function archiveStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.status = 'archived';
    if (student.classId) {
      await ClassModel.findByIdAndUpdate(student.classId, {
        $pull: { studentIds: student._id },
      });
    }
    await student.save();

    await logActivity({
      userId: req.user._id,
      action: 'ARCHIVE_STUDENT',
      entityType: 'Student',
      entityId: student._id,
      description: `Archived student ${student.fullName} (${student.studentId})`,
    });

    res.json({ message: 'Student archived successfully', student });
  } catch (err) {
    next(err);
  }
}
