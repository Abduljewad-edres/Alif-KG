import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Parent from '../models/Parent.js';
import ClassModel from '../models/Class.js';
import Student from '../models/Student.js';
import FeeSetting from '../models/FeeSetting.js';
import Invoice from '../models/Invoice.js';
import Attendance from '../models/Attendance.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import { getNextSequence } from '../models/Counter.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  ethiopianToGregorian,
  getCurrentEthiopianDate,
  getDaysInEthiopianMonth,
} from './ethiopianCalendar.js';

dotenv.config();

export async function seedIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    const newAdminExists = await User.findOne({ email: 'admin@alif.com' });
    if (!newAdminExists) {
      const oldAdmin = await User.findOne({ email: 'admin@alifkg.com', role: 'admin' });
      if (oldAdmin) {
        oldAdmin.email = 'admin@alif.com';
        oldAdmin.username = 'admin@alif.com';
        oldAdmin.password = 'Ad123456';
        await oldAdmin.save();
      }
    }
    return { seeded: false };
  }
  return seedDatabase();
}

export async function seedDatabase() {
  const admin = await User.create({
    fullName: 'Alif Administrator',
    email: 'admin@alif.com',
    username: 'admin@alif.com',
    phone: '+251911000001',
    password: 'Ad123456',
    role: 'admin',
    isActive: true,
  });

  const teacherUser1 = await User.create({
    fullName: 'Selamawit Bekele',
    email: 'teacher1@alifkg.com',
    username: 'teacher1',
    phone: '+251911000002',
    password: 'Password123!',
    role: 'teacher',
    isActive: true,
  });

  const teacherUser2 = await User.create({
    fullName: 'Dawit Tadesse',
    email: 'teacher2@alifkg.com',
    username: 'teacher2',
    phone: '+251911000003',
    password: 'Password123!',
    role: 'teacher',
    isActive: true,
  });

  const parentUser1 = await User.create({
    fullName: 'Abebe Kebede',
    email: 'parent1@alifkg.com',
    username: 'parent1',
    phone: '+251911000004',
    password: 'Password123!',
    role: 'parent',
    isActive: true,
  });

  const parentUser2 = await User.create({
    fullName: 'Hanna Tesfaye',
    email: 'parent2@alifkg.com',
    username: 'parent2',
    phone: '+251911000005',
    password: 'Password123!',
    role: 'parent',
    isActive: true,
  });

  const teacher1 = await Teacher.create({
    userId: teacherUser1._id,
    teacherId: await getNextSequence('teacher', 'TCH', 4),
    gender: 'Female',
    qualification: 'B.Ed. Early Childhood Education',
    address: 'Bole, Addis Ababa',
  });

  const teacher2 = await Teacher.create({
    userId: teacherUser2._id,
    teacherId: await getNextSequence('teacher', 'TCH', 4),
    gender: 'Male',
    qualification: 'Diploma in Kindergarten Pedagogy',
    address: 'Yeka, Addis Ababa',
  });

  const parent1 = await Parent.create({
    userId: parentUser1._id,
    parentId: await getNextSequence('parent', 'PAR', 4),
    relationship: 'Father',
    address: 'Bole Sub-City, Addis Ababa',
  });

  const parent2 = await Parent.create({
    userId: parentUser2._id,
    parentId: await getNextSequence('parent', 'PAR', 4),
    relationship: 'Mother',
    address: 'Kirkos Sub-City, Addis Ababa',
  });

  const class1 = await ClassModel.create({
    classId: await getNextSequence('class', 'CLS', 4),
    className: 'KG-1 Rose',
    classLevel: 'KG-1',
    academicYear: '2019 E.C.',
    teacherIds: [teacher1._id],
    capacity: 25,
    isActive: true,
  });

  const class2 = await ClassModel.create({
    classId: await getNextSequence('class', 'CLS', 4),
    className: 'KG-2 Sunflower',
    classLevel: 'KG-2',
    academicYear: '2019 E.C.',
    teacherIds: [teacher2._id],
    capacity: 25,
    isActive: true,
  });

  teacher1.assignedClasses = [class1._id];
  await teacher1.save();
  teacher2.assignedClasses = [class2._id];
  await teacher2.save();

  const student1 = await Student.create({
    studentId: await getNextSequence('student', 'STD', 4),
    fullName: 'Lina Abebe',
    gender: 'Female',
    dateOfBirth: new Date('2022-03-14'),
    classId: class1._id,
    parentIds: [parent1._id],
    medicalNotes: 'No known allergies',
    emergencyContact: { name: 'Abebe Kebede', phone: '+251911000004', relationship: 'Father' },
    status: 'active',
  });

  const student2 = await Student.create({
    studentId: await getNextSequence('student', 'STD', 4),
    fullName: 'Yonas Abebe',
    gender: 'Male',
    dateOfBirth: new Date('2021-07-22'),
    classId: class2._id,
    parentIds: [parent1._id],
    medicalNotes: '',
    emergencyContact: { name: 'Abebe Kebede', phone: '+251911000004', relationship: 'Father' },
    status: 'active',
  });

  const student3 = await Student.create({
    studentId: await getNextSequence('student', 'STD', 4),
    fullName: 'Sara Hanna',
    gender: 'Female',
    dateOfBirth: new Date('2022-01-10'),
    classId: class1._id,
    parentIds: [parent2._id],
    medicalNotes: 'Mild peanut sensitivity',
    emergencyContact: { name: 'Hanna Tesfaye', phone: '+251911000005', relationship: 'Mother' },
    status: 'active',
  });

  class1.studentIds = [student1._id, student3._id];
  await class1.save();
  class2.studentIds = [student2._id];
  await class2.save();

  parent1.children = [student1._id, student2._id];
  await parent1.save();
  parent2.children = [student3._id];
  await parent2.save();

  const fee = await FeeSetting.create({
    feeName: 'Monthly Tuition Fee',
    amount: 3500,
    currency: 'ETB',
    isActive: true,
    updatedBy: admin._id,
    history: [
      {
        previousAmount: 0,
        newAmount: 3500,
        updatedBy: admin._id,
        note: 'Standard monthly tuition fee configured',
      },
    ],
  });

  const now = new Date();
  const etNow = getCurrentEthiopianDate();
  const month = etNow.month;
  const year = etNow.year;
  const ym = `${year}${String(month).padStart(2, '0')}`;
  const dueDate = ethiopianToGregorian(year, month, Math.min(10, getDaysInEthiopianMonth(year, month)));

  const inv1 = await Invoice.create({
    invoiceNumber: `INV-${ym}-${await getNextSequence(`invoice-${ym}`, '', 4)}`,
    studentId: student1._id,
    parentId: parent1._id,
    month,
    year,
    totalAmount: fee.amount,
    paidAmount: fee.amount,
    balance: 0,
    status: 'Paid',
    dueDate,
  });

  await Payment.create({
    paymentId: await getNextSequence('payment', 'PAY', 5),
    invoiceId: inv1._id,
    studentId: student1._id,
    parentId: parent1._id,
    amount: fee.amount,
    method: 'Online',
    provider: 'Telebirr',
    transactionReference: `TB-SEED-${Date.now()}`,
    status: 'Paid',
    paidAt: new Date(),
    verifiedAt: new Date(),
    receiptNumber: `RCP-${ym}-${await getNextSequence(`receipt-${ym}`, '', 4)}`,
  });

  await Invoice.create({
    invoiceNumber: `INV-${ym}-${await getNextSequence(`invoice-${ym}`, '', 4)}`,
    studentId: student2._id,
    parentId: parent1._id,
    month,
    year,
    totalAmount: fee.amount,
    paidAmount: 0,
    balance: fee.amount,
    status: 'Unpaid',
    dueDate,
  });

  await Invoice.create({
    invoiceNumber: `INV-${ym}-${await getNextSequence(`invoice-${ym}`, '', 4)}`,
    studentId: student3._id,
    parentId: parent2._id,
    month,
    year,
    totalAmount: fee.amount,
    paidAmount: 0,
    balance: fee.amount,
    status: 'Unpaid',
    dueDate,
  });

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  await Attendance.create([
    {
      studentId: student1._id,
      classId: class1._id,
      teacherId: teacher1._id,
      date: today,
      status: 'Present',
      remarks: 'Arrived on time',
    },
    {
      studentId: student3._id,
      classId: class1._id,
      teacherId: teacher1._id,
      date: today,
      status: 'Late',
      remarks: 'Arrived 10 mins late',
    },
  ]);

  await Notification.create([
    {
      userId: parentUser1._id,
      title: 'Welcome to ALIF KG Portal',
      message: 'You can track daily attendance and pay monthly tuition fees online or manually.',
      type: 'announcement',
    },
    {
      userId: parentUser1._id,
      title: 'Monthly Tuition Invoice',
      message: `Monthly tuition invoice for Yonas Abebe (${fee.amount} ETB) is currently unpaid.`,
      type: 'invoice',
    },
  ]);

  return { seeded: true };
}

// Allow running directly via `node utils/seed.js`
const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(currentFile)) {
  (async () => {
    try {
      await connectDB();
      const result = await seedIfEmpty();
      console.log('Seed result:', result);
    } catch (err) {
      console.error('Seed error:', err);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
    }
  })();
}
