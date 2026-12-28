import mongoose from 'mongoose';

const classSchema = new mongoose.Schema({
  classId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  className: {
    type: String,
    required: [true, 'Class name is required'],
    trim: true,
  },
  classLevel: {
    type: String,
    required: [true, 'Class level is required'],
    trim: true,
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    trim: true,
  },
  teacherIds: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
    },
  ],
  studentIds: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
    },
  ],
  capacity: {
    type: Number,
    default: 25,
    min: 1,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const ClassModel = mongoose.model('Class', classSchema);
export default ClassModel;
