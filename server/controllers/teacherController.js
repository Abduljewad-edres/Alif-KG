import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import ClassModel from '../models/Class.js';
import { getNextSequence } from '../models/Counter.js';
import { logActivity } from '../utils/activityLogger.js';

export async function createTeacher(req, res, next) {
  try {
    const {
      fullName,
      email,
      username,
      phone,
      password,
      gender,
      qualification,
      address,
      assignedClasses = [],
    } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      username: username ? username.toLowerCase().trim() : undefined,
      phone: phone || '',
      password,
      role: 'teacher',
      isActive: true,
    });

    const teacherId = await getNextSequence('teacher', 'TCH', 4);
    const teacher = await Teacher.create({
      userId: user._id,
      teacherId,
      gender: gender || 'Female',
      qualification: qualification || '',
      address: address || '',
      assignedClasses,
    });

    if (assignedClasses.length > 0) {
      await ClassModel.updateMany(
        { _id: { $in: assignedClasses } },
        { $addToSet: { teacherIds: teacher._id } }
      );
    }

    await logActivity({
      userId: req.user._id,
      action: 'CREATE_TEACHER',
      entityType: 'Teacher',
      entityId: teacher._id,
      description: `Registered teacher ${user.fullName} (${teacher.teacherId})`,
    });

    const populated = await Teacher.findById(teacher._id)
      .populate('userId', 'fullName email username phone isActive role')
      .populate('assignedClasses', 'classId className classLevel academicYear');

    res.status(201).json({ teacher: populated });
  } catch (err) {
    next(err);
  }
}

export async function listTeachers(req, res, next) {
  try {
    const teachers = await Teacher.find()
      .populate('userId', 'fullName email username phone isActive role createdAt')
      .populate('assignedClasses', 'classId className classLevel academicYear')
      .sort({ createdAt: -1 });

    const { search } = req.query;
    const filtered = search
      ? teachers.filter((t) => {
          const q = search.toLowerCase();
          return (
            t.teacherId.toLowerCase().includes(q) ||
            t.userId?.fullName?.toLowerCase().includes(q) ||
            t.userId?.email?.toLowerCase().includes(q)
          );
        })
      : teachers;

    res.json({ teachers: filtered });
  } catch (err) {
    next(err);
  }
}

export async function getTeacher(req, res, next) {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('userId', 'fullName email username phone isActive role')
      .populate('assignedClasses', 'classId className classLevel academicYear');

    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    res.json({ teacher });
  } catch (err) {
    next(err);
  }
}

export async function updateTeacher(req, res, next) {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const user = await User.findById(teacher.userId);
    if (!user) {
      return res.status(404).json({ message: 'Linked user account not found' });
    }

    const {
      fullName,
      email,
      username,
      phone,
      password,
      isActive,
      gender,
      qualification,
      address,
      assignedClasses,
    } = req.body;

    if (fullName !== undefined) user.fullName = fullName.trim();
    if (email !== undefined) user.email = email.toLowerCase().trim();
    if (username !== undefined) user.username = username ? username.toLowerCase().trim() : undefined;
    if (phone !== undefined) user.phone = phone;
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (password) user.password = password;
    await user.save();

    if (gender !== undefined) teacher.gender = gender;
    if (qualification !== undefined) teacher.qualification = qualification;
    if (address !== undefined) teacher.address = address;

    if (Array.isArray(assignedClasses)) {
      const oldIds = teacher.assignedClasses.map(String);
      const newIds = assignedClasses.map(String);
      const removed = oldIds.filter((id) => !newIds.includes(id));
      const added = newIds.filter((id) => !oldIds.includes(id));

      if (removed.length > 0) {
        await ClassModel.updateMany(
          { _id: { $in: removed } },
          { $pull: { teacherIds: teacher._id } }
        );
      }
      if (added.length > 0) {
        await ClassModel.updateMany(
          { _id: { $in: added } },
          { $addToSet: { teacherIds: teacher._id } }
        );
      }
      teacher.assignedClasses = newIds;
    }

    await teacher.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_TEACHER',
      entityType: 'Teacher',
      entityId: teacher._id,
      description: `Updated teacher ${user.fullName} (${teacher.teacherId})`,
    });

    const populated = await Teacher.findById(teacher._id)
      .populate('userId', 'fullName email username phone isActive role')
      .populate('assignedClasses', 'classId className classLevel academicYear');

    res.json({ teacher: populated });
  } catch (err) {
    next(err);
  }
}

export async function deactivateTeacher(req, res, next) {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const user = await User.findByIdAndUpdate(
      teacher.userId,
      { isActive: false },
      { new: true }
    );

    await logActivity({
      userId: req.user._id,
      action: 'DEACTIVATE_TEACHER',
      entityType: 'Teacher',
      entityId: teacher._id,
      description: `Deactivated teacher ${user?.fullName || teacher.teacherId}`,
    });

    res.json({ message: 'Teacher account deactivated', teacher });
  } catch (err) {
    next(err);
  }
}
