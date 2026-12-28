import User from '../models/User.js';
import Parent from '../models/Parent.js';
import Student from '../models/Student.js';
import { getNextSequence } from '../models/Counter.js';
import { logActivity } from '../utils/activityLogger.js';

export async function createParent(req, res, next) {
  try {
    const {
      fullName,
      email,
      username,
      phone,
      password,
      relationship,
      address,
      children = [],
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
      role: 'parent',
      isActive: true,
    });

    const parentId = await getNextSequence('parent', 'PAR', 4);
    const parent = await Parent.create({
      userId: user._id,
      parentId,
      relationship: relationship || 'Parent',
      address: address || '',
      children,
    });

    if (children.length > 0) {
      await Student.updateMany(
        { _id: { $in: children } },
        { $addToSet: { parentIds: parent._id } }
      );
    }

    await logActivity({
      userId: req.user._id,
      action: 'CREATE_PARENT',
      entityType: 'Parent',
      entityId: parent._id,
      description: `Registered parent ${user.fullName} (${parent.parentId})`,
    });

    const populated = await Parent.findById(parent._id)
      .populate('userId', 'fullName email username phone isActive role')
      .populate('children', 'studentId fullName gender classId status');

    res.status(201).json({ parent: populated });
  } catch (err) {
    next(err);
  }
}

export async function listParents(req, res, next) {
  try {
    const parents = await Parent.find()
      .populate('userId', 'fullName email username phone isActive role createdAt')
      .populate({
        path: 'children',
        select: 'studentId fullName gender classId status',
        populate: { path: 'classId', select: 'className classLevel' },
      })
      .sort({ createdAt: -1 });

    const { search } = req.query;
    const filtered = search
      ? parents.filter((p) => {
          const q = search.toLowerCase();
          return (
            p.parentId.toLowerCase().includes(q) ||
            p.userId?.fullName?.toLowerCase().includes(q) ||
            p.userId?.email?.toLowerCase().includes(q)
          );
        })
      : parents;

    res.json({ parents: filtered });
  } catch (err) {
    next(err);
  }
}

export async function getParent(req, res, next) {
  try {
    const parent = await Parent.findById(req.params.id)
      .populate('userId', 'fullName email username phone isActive role')
      .populate({
        path: 'children',
        populate: { path: 'classId', select: 'classId className classLevel academicYear' },
      });

    if (!parent) {
      return res.status(404).json({ message: 'Parent not found' });
    }
    res.json({ parent });
  } catch (err) {
    next(err);
  }
}

export async function updateParent(req, res, next) {
  try {
    const parent = await Parent.findById(req.params.id);
    if (!parent) {
      return res.status(404).json({ message: 'Parent not found' });
    }

    const user = await User.findById(parent.userId);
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
      relationship,
      address,
      children,
    } = req.body;

    if (fullName !== undefined) user.fullName = fullName.trim();
    if (email !== undefined) user.email = email.toLowerCase().trim();
    if (username !== undefined) user.username = username ? username.toLowerCase().trim() : undefined;
    if (phone !== undefined) user.phone = phone;
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (password) user.password = password;
    await user.save();

    if (relationship !== undefined) parent.relationship = relationship;
    if (address !== undefined) parent.address = address;

    if (Array.isArray(children)) {
      const oldIds = parent.children.map(String);
      const newIds = children.map(String);
      const removed = oldIds.filter((id) => !newIds.includes(id));
      const added = newIds.filter((id) => !oldIds.includes(id));

      if (removed.length > 0) {
        await Student.updateMany(
          { _id: { $in: removed } },
          { $pull: { parentIds: parent._id } }
        );
      }
      if (added.length > 0) {
        await Student.updateMany(
          { _id: { $in: added } },
          { $addToSet: { parentIds: parent._id } }
        );
      }
      parent.children = newIds;
    }

    await parent.save();

    await logActivity({
      userId: req.user._id,
      action: 'UPDATE_PARENT',
      entityType: 'Parent',
      entityId: parent._id,
      description: `Updated parent ${user.fullName} (${parent.parentId})`,
    });

    const populated = await Parent.findById(parent._id)
      .populate('userId', 'fullName email username phone isActive role')
      .populate('children', 'studentId fullName gender classId status');

    res.json({ parent: populated });
  } catch (err) {
    next(err);
  }
}

export async function deactivateParent(req, res, next) {
  try {
    const parent = await Parent.findById(req.params.id);
    if (!parent) {
      return res.status(404).json({ message: 'Parent not found' });
    }

    const user = await User.findByIdAndUpdate(
      parent.userId,
      { isActive: false },
      { new: true }
    );

    await logActivity({
      userId: req.user._id,
      action: 'DEACTIVATE_PARENT',
      entityType: 'Parent',
      entityId: parent._id,
      description: `Deactivated parent ${user?.fullName || parent.parentId}`,
    });

    res.json({ message: 'Parent account deactivated', parent });
  } catch (err) {
    next(err);
  }
}

export async function getOwnChildren(req, res, next) {
  try {
    const parent = await Parent.findOne({ userId: req.user._id }).populate({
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

    res.json({ parent, children: parent.children || [] });
  } catch (err) {
    next(err);
  }
}
