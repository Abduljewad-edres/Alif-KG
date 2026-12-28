import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Parent from '../models/Parent.js';
import { signToken } from '../middleware/auth.js';
import { logActivity } from '../utils/activityLogger.js';

async function getRoleProfile(user) {
  if (user.role === 'teacher') {
    return Teacher.findOne({ userId: user._id }).populate('assignedClasses', 'classId className classLevel academicYear');
  }
  if (user.role === 'parent') {
    return Parent.findOne({ userId: user._id }).populate({
      path: 'children',
      populate: { path: 'classId', select: 'classId className classLevel academicYear' },
    });
  }
  return null;
}

export async function login(req, res, next) {
  try {
    const rawIdentifier = req.body.identifier || req.body.email || req.body.username;
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({ message: 'Email/username and password are required' });
    }

    const identifier = String(rawIdentifier).trim().toLowerCase();
    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Please contact an administrator.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = signToken(user);
    const profile = await getRoleProfile(user);

    await logActivity({
      userId: user._id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user._id,
      description: `${user.fullName} (${user.role}) logged in`,
    });

    const userSafe = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
    };

    res.json({ token, user: userSafe, profile });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user) {
      await logActivity({
        userId: req.user._id,
        action: 'LOGOUT',
        entityType: 'User',
        entityId: req.user._id,
        description: `${req.user.fullName} logged out`,
      });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const profile = await getRoleProfile(req.user);
    res.json({
      user: {
        _id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        username: req.user.username,
        phone: req.user.phone,
        role: req.user.role,
        isActive: req.user.isActive,
      },
      profile,
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    await logActivity({
      userId: user._id,
      action: 'CHANGE_PASSWORD',
      entityType: 'User',
      entityId: user._id,
      description: `${user.fullName} changed password`,
    });

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const { fullName, phone } = req.body;
    const updates = {};
    if (fullName !== undefined) updates.fullName = String(fullName).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
}
