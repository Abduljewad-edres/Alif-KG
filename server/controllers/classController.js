import ClassModel from '../models/Class.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import { getNextSequence } from '../models/Counter.js';
import { logActivity } from '../utils/activityLogger.js';

export async function createClass(req, res, next) {
  try {
    const {
      className,
      classLevel,
      academicYear,
      capacity = 25,
      teacherIds = [],
      studentIds = [],
    } = req.body;

    if (!className || !classLevel || !academicYear) {
      return res.status(400).json({ message: 'Class name, level, and academic year are required' });
    }

    if (studentIds.length > Number(capacity)) {
      return res.status(400).json({ message: 'Assigned students exceed class capacity' });
    }

    const classId = await getNextSequence('class', 'CLS', 4);
    const created = await ClassModel.create({
      classId,
      className: className.trim(),
      classLevel: classLevel.trim(),
      academicYear: academicYear.trim(),
      capacity: Number(capacity),
      teacherIds,
      studentIds,
      isActive: true,
    });

    if (teacherIds.length > 0) {
      await Teacher.updateMany(
        { _id: { $in: teacherIds } },
        { $addToSet: { assignedClasses: created._id } }
      );
    }

    if (studentIds.length > 0) {
      await Student.updateMany(
        { _id: { $in: studentIds } },
        { classId: created._id }
      );
    }

    await logActivity({
      userId: req.user._id,
      action: 'CREATE_CLASS',
      entityType: 'Class',
      entityId: created._id,
      description: `Created class ${created.className} (${created.classId})`,
    });

    const populated = await ClassModel.findById(created._id)
      .populate({
        path: 'teacherIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate('studentIds', 'studentId fullName gender status');

    res.status(201).json({ class: populated });
  } catch (err) {
    next(err);
  }
}

export async function listClasses(req, res, next) {
  try {
    const filter = {};
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ userId: req.user._id });
      if (!teacher) return res.json({ classes: [] });
      filter._id = { $in: teacher.assignedClasses };
    }

    const classes = await ClassModel.find(filter)
      .populate({
        path: 'teacherIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate('studentIds', 'studentId fullName gender status photo')
      .sort({ createdAt: -1 });

    res.json({ classes });
  } catch (err) {
    next(err);
  }
}

export async function updateClass(req, res, next) {
  try {
    const cls = await ClassModel.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const { className, classLevel, academicYear, capacity, isActive } = req.body;
    if (className !== undefined) cls.className = className.trim();
    if (classLevel !== undefined) cls.classLevel = classLevel.trim();
    if (academicYear !== undefined) cls.academicYear = academicYear.trim();
    if (capacity !== undefined) {
      if (Number(capacity) < cls.studentIds.length) {
        return res.status(400).json({ message: 'Capacity cannot be less than currently enrolled students' });
      }
      cls.capacity = Number(capacity);
    }
    if (isActive !== undefined) cls.isActive = Boolean(isActive);

    await cls.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_CLASS',
      entityType: 'Class',
      entityId: cls._id,
      description: `Updated class ${cls.className} (${cls.classId})`,
    });

    const populated = await ClassModel.findById(cls._id)
      .populate({
        path: 'teacherIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate('studentIds', 'studentId fullName gender status');

    res.json({ class: populated });
  } catch (err) {
    next(err);
  }
}

export async function assignClassMembers(req, res, next) {
  try {
    const cls = await ClassModel.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const { teacherIds, studentIds } = req.body;

    if (Array.isArray(teacherIds)) {
      const oldTeachers = cls.teacherIds.map(String);
      const newTeachers = teacherIds.map(String);
      const removedTeachers = oldTeachers.filter((id) => !newTeachers.includes(id));
      const addedTeachers = newTeachers.filter((id) => !oldTeachers.includes(id));

      if (removedTeachers.length > 0) {
        await Teacher.updateMany(
          { _id: { $in: removedTeachers } },
          { $pull: { assignedClasses: cls._id } }
        );
      }
      if (addedTeachers.length > 0) {
        await Teacher.updateMany(
          { _id: { $in: addedTeachers } },
          { $addToSet: { assignedClasses: cls._id } }
        );
      }
      cls.teacherIds = newTeachers;
    }

    if (Array.isArray(studentIds)) {
      if (studentIds.length > cls.capacity) {
        return res.status(400).json({ message: `Cannot assign more than ${cls.capacity} students` });
      }

      const oldStudents = cls.studentIds.map(String);
      const newStudents = studentIds.map(String);
      const removedStudents = oldStudents.filter((id) => !newStudents.includes(id));
      const addedStudents = newStudents.filter((id) => !oldStudents.includes(id));

      if (removedStudents.length > 0) {
        await Student.updateMany(
          { _id: { $in: removedStudents }, classId: cls._id },
          { classId: null }
        );
      }
      if (addedStudents.length > 0) {
        // Remove newly added students from any previous class
        await ClassModel.updateMany(
          { _id: { $ne: cls._id }, studentIds: { $in: addedStudents } },
          { $pull: { studentIds: { $in: addedStudents } } }
        );
        await Student.updateMany(
          { _id: { $in: addedStudents } },
          { classId: cls._id }
        );
      }
      cls.studentIds = newStudents;
    }

    await cls.save();

    await logActivity({
      userId: req.user._id,
      action: 'ASSIGN_CLASS',
      entityType: 'Class',
      entityId: cls._id,
      description: `Updated teacher/student assignments for ${cls.className}`,
    });

    const populated = await ClassModel.findById(cls._id)
      .populate({
        path: 'teacherIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate('studentIds', 'studentId fullName gender status');

    res.json({ class: populated });
  } catch (err) {
    next(err);
  }
}

export async function getTeacherClasses(req, res, next) {
  try {
    const teacher = await Teacher.findOne({ userId: req.user._id });
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher profile not found' });
    }

    const classes = await ClassModel.find({
      _id: { $in: teacher.assignedClasses },
      isActive: true,
    })
      .populate({
        path: 'teacherIds',
        populate: { path: 'userId', select: 'fullName email phone' },
      })
      .populate({
        path: 'studentIds',
        match: { status: 'active' },
        select: 'studentId fullName gender dateOfBirth photo status medicalNotes emergencyContact',
      });

    res.json({ teacher, classes });
  } catch (err) {
    next(err);
  }
}
