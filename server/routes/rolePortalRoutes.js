import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getTeacherClasses } from '../controllers/classController.js';
import { getOwnChildren } from '../controllers/parentController.js';
import { getParentAttendance } from '../controllers/attendanceController.js';
import { getParentInvoices } from '../controllers/invoiceController.js';

export const teacherPortalRouter = express.Router();
teacherPortalRouter.use(protect, authorize('teacher'));
teacherPortalRouter.get('/classes', getTeacherClasses);

export const parentPortalRouter = express.Router();
parentPortalRouter.use(protect, authorize('parent'));
parentPortalRouter.get('/children', getOwnChildren);
parentPortalRouter.get('/attendance', getParentAttendance);
parentPortalRouter.get('/invoices', getParentInvoices);
