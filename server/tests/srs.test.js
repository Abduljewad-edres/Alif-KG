import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../app.js';
import { seedDatabase } from '../utils/seed.js';
import { signWebhookPayload } from '../services/paymentGateway.js';
import {
  gregorianToEthiopian,
  ethiopianToGregorian,
  getDaysInEthiopianMonth,
} from '../utils/ethiopianCalendar.js';

let mongod;
let adminToken;
let teacher1Token;
let teacher2Token;
let parent1Token;
let parent2Token;

let class1Id;
let class2Id;
let student1Id; // child of parent1 in class1
let student2Id; // child of parent1 in class2
let student3Id; // child of parent2 in class1
let parent1UnpaidInvoice;
let parent2UnpaidInvoice;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase();

  const login = async (email, password = 'Password123!') => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ identifier: email, password });
    assert.equal(res.status, 200);
    return res.body.token;
  };

  adminToken = await login('admin@alif.com', 'Ad123456');
  teacher1Token = await login('teacher1@alifkg.com');
  teacher2Token = await login('teacher2@alifkg.com');
  parent1Token = await login('parent1@alifkg.com');
  parent2Token = await login('parent2@alifkg.com');

  const classesRes = await request(app)
    .get('/api/classes')
    .set('Authorization', `Bearer ${adminToken}`);
  const cls1 = classesRes.body.classes.find((c) => c.className === 'KG-1 Rose');
  const cls2 = classesRes.body.classes.find((c) => c.className === 'KG-2 Sunflower');
  class1Id = cls1._id;
  class2Id = cls2._id;

  const stuRes = await request(app)
    .get('/api/students')
    .set('Authorization', `Bearer ${adminToken}`);
  student1Id = stuRes.body.students.find((s) => s.fullName === 'Lina Abebe')._id;
  student2Id = stuRes.body.students.find((s) => s.fullName === 'Yonas Abebe')._id;
  student3Id = stuRes.body.students.find((s) => s.fullName === 'Sara Hanna')._id;

  const p1InvRes = await request(app)
    .get('/api/parent/invoices')
    .set('Authorization', `Bearer ${parent1Token}`);
  parent1UnpaidInvoice = p1InvRes.body.invoices.find((i) => i.status === 'Unpaid');

  const p2InvRes = await request(app)
    .get('/api/parent/invoices')
    .set('Authorization', `Bearer ${parent2Token}`);
  parent2UnpaidInvoice = p2InvRes.body.invoices.find((i) => i.status === 'Unpaid');
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('ALIF KG SRS Acceptance & Security Tests', () => {
  it('1. Admin logs in and opens Admin dashboard', async () => {
    const res = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.stats.totalStudents, 3);
    assert.equal(res.body.stats.totalTeachers, 2);
    assert.equal(res.body.stats.totalParents, 2);
  });

  it('2. Teacher opening another teacher’s class attendance is denied (403)', async () => {
    const res = await request(app)
      .get(`/api/attendance?classId=${class2Id}`)
      .set('Authorization', `Bearer ${teacher1Token}`);
    assert.equal(res.status, 403);
  });

  it('3. Parent opening another parent’s child is denied (403)', async () => {
    const res = await request(app)
      .get(`/api/students/${student3Id}`)
      .set('Authorization', `Bearer ${parent1Token}`);
    assert.equal(res.status, 403);
  });

  it('4. Teacher submitting duplicate attendance for same student and date is rejected (409)', async () => {
    const date = '2026-12-10';
    const first = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ classId: class1Id, date, studentId: student1Id, status: 'Present' });
    assert.equal(first.status, 201);

    const dup = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ classId: class1Id, date, studentId: student1Id, status: 'Late' });
    assert.equal(dup.status, 409);
  });

  it('5. Parent submitting amount below or above invoice total is rejected (400)', async () => {
    const under = await request(app)
      .post('/api/payments/manual')
      .set('Authorization', `Bearer ${parent1Token}`)
      .send({
        invoiceId: parent1UnpaidInvoice._id,
        amount: parent1UnpaidInvoice.balance - 100,
        provider: 'Cash',
      });
    assert.equal(under.status, 400);

    const over = await request(app)
      .post('/api/payments/manual')
      .set('Authorization', `Bearer ${parent1Token}`)
      .send({
        invoiceId: parent1UnpaidInvoice._id,
        amount: parent1UnpaidInvoice.balance + 100,
        provider: 'Cash',
      });
    assert.equal(over.status, 400);
  });

  it('6. Parent submits manual payment -> Pending; Admin rejects -> Invoice remains Unpaid', async () => {
    const submit = await request(app)
      .post('/api/payments/manual')
      .set('Authorization', `Bearer ${parent1Token}`)
      .send({
        invoiceId: parent1UnpaidInvoice._id,
        amount: parent1UnpaidInvoice.balance,
        provider: 'Bank Transfer',
        transactionReference: 'CBE-REF-REJ-1',
      });
    assert.equal(submit.status, 201);
    assert.equal(submit.body.payment.status, 'Pending');

    const reject = await request(app)
      .put(`/api/payments/${submit.body.payment._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'reject', rejectionReason: 'Invalid bank slip' });
    assert.equal(reject.status, 200);
    assert.equal(reject.body.payment.status, 'Rejected');
    assert.equal(reject.body.invoice.status, 'Unpaid');
    assert.equal(reject.body.invoice.balance, parent1UnpaidInvoice.totalAmount);
  });

  it('7. Parent submits manual payment -> Admin approves -> Invoice becomes Paid & receipt generated', async () => {
    const submit = await request(app)
      .post('/api/payments/manual')
      .set('Authorization', `Bearer ${parent1Token}`)
      .send({
        invoiceId: parent1UnpaidInvoice._id,
        amount: parent1UnpaidInvoice.balance,
        provider: 'Cash',
        transactionReference: 'CASH-OK-1',
      });
    assert.equal(submit.status, 201);

    const approve = await request(app)
      .put(`/api/payments/${submit.body.payment._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'approve' });
    assert.equal(approve.status, 200);
    assert.equal(approve.body.payment.status, 'Paid');
    assert.ok(approve.body.payment.receiptNumber);
    assert.equal(approve.body.invoice.status, 'Paid');
    assert.equal(approve.body.invoice.balance, 0);

    const receipt = await request(app)
      .get(`/api/payments/${submit.body.payment._id}/receipt`)
      .set('Authorization', `Bearer ${parent1Token}`);
    assert.equal(receipt.status, 200);
    assert.equal(receipt.body.receipt.receiptNumber, approve.body.payment.receiptNumber);
  });

  it('8. Online gateway confirms payment & duplicate callback is idempotent', async () => {
    const init = await request(app)
      .post('/api/payments/online')
      .set('Authorization', `Bearer ${parent2Token}`)
      .send({
        invoiceId: parent2UnpaidInvoice._id,
        provider: 'Telebirr',
        amount: parent2UnpaidInvoice.balance,
      });
    assert.equal(init.status, 201);
    const { payment, checkout } = init.body;

    // Invalid signature rejected
    const badWebhook = await request(app)
      .post('/api/payments/webhook')
      .send({
        provider: 'Telebirr',
        paymentId: payment.paymentId,
        transactionReference: checkout.transactionReference,
        amount: payment.amount,
        status: 'Paid',
        signature: 'bad_signature',
      });
    assert.equal(badWebhook.status, 401);

    // Valid signed webhook
    const signature = signWebhookPayload({
      provider: 'Telebirr',
      paymentId: payment.paymentId,
      transactionReference: checkout.transactionReference,
      amount: payment.amount,
      status: 'Paid',
    });

    const okWebhook = await request(app)
      .post('/api/payments/webhook')
      .send({
        provider: 'Telebirr',
        paymentId: payment.paymentId,
        transactionReference: checkout.transactionReference,
        amount: payment.amount,
        status: 'Paid',
        signature,
      });
    assert.equal(okWebhook.status, 200);
    assert.equal(okWebhook.body.payment.status, 'Paid');
    assert.equal(okWebhook.body.invoice.status, 'Paid');

    // Duplicate callback does not create duplicate transaction
    const dupWebhook = await request(app)
      .post('/api/payments/webhook')
      .send({
        provider: 'Telebirr',
        paymentId: payment.paymentId,
        transactionReference: checkout.transactionReference,
        amount: payment.amount,
        status: 'Paid',
        signature,
      });
    assert.equal(dupWebhook.status, 200);
    assert.equal(dupWebhook.body.idempotent, true);
  });

  it('9. Parent views payment history -> only own children’s transactions appear', async () => {
    const res = await request(app)
      .get('/api/payments/history')
      .set('Authorization', `Bearer ${parent1Token}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.payments.length >= 1);
    for (const p of res.body.payments) {
      assert.notEqual(String(p.studentId._id), String(student3Id));
    }
  });

  it('10. Standard fee changes -> previously issued invoices remain unchanged', async () => {
    const beforeAmount = parent1UnpaidInvoice.totalAmount;
    const upd = await request(app)
      .put('/api/fees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: beforeAmount + 1000 });
    assert.equal(upd.status, 200);

    const invCheck = await request(app)
      .get(`/api/invoices/${parent1UnpaidInvoice._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(invCheck.status, 200);
    assert.equal(invCheck.body.invoice.totalAmount, beforeAmount);
  });

  it('11. Admin deactivates an account -> deactivated user cannot log in (403)', async () => {
    const teachersRes = await request(app)
      .get('/api/teachers')
      .set('Authorization', `Bearer ${adminToken}`);
    const t2 = teachersRes.body.teachers.find((t) => t.userId.email === 'teacher2@alifkg.com');

    const deact = await request(app)
      .delete(`/api/teachers/${t2._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deact.status, 200);

    const loginAttempt = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'teacher2@alifkg.com', password: 'Password123!' });
    assert.equal(loginAttempt.status, 403);
  });

  it('12. Parent pays online with uploaded receipt -> Admin reviews & approves -> Parent sees Paid Receipt sent by Admin', async () => {
    const genRes = await request(app)
      .post('/api/invoices/generate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ month: 1, year: 2027, studentIds: [student1Id] });
    assert.equal(genRes.status, 201);
    const inv = genRes.body.invoices[0];

    const uploadRes = await request(app)
      .post('/api/payments/online')
      .set('Authorization', `Bearer ${parent1Token}`)
      .field('invoiceId', String(inv._id))
      .field('provider', 'CBE Birr')
      .field('amount', String(inv.balance))
      .field('transactionReference', 'CBE-ONLINE-RCP-999')
      .attach('paymentProof', Buffer.from('fake-png-receipt-bytes'), {
        filename: 'cbe-receipt.png',
        contentType: 'image/png',
      });

    assert.equal(uploadRes.status, 201);
    assert.equal(uploadRes.body.payment.status, 'Pending');
    assert.ok(uploadRes.body.payment.paymentProof.startsWith('/uploads/proofs/'));

    const approveRes = await request(app)
      .put(`/api/payments/${uploadRes.body.payment._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'approve' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.payment.status, 'Paid');
    assert.ok(approveRes.body.payment.receiptNumber);
    assert.equal(approveRes.body.invoice.status, 'Paid');

    const receiptRes = await request(app)
      .get(`/api/payments/${uploadRes.body.payment._id}/receipt`)
      .set('Authorization', `Bearer ${parent1Token}`);
    assert.equal(receiptRes.status, 200);
    assert.equal(receiptRes.body.receipt.sentByAdmin, true);
    assert.equal(receiptRes.body.receipt.verifiedBy, 'Alif Administrator');
    assert.equal(receiptRes.body.receipt.paymentProof, uploadRes.body.payment.paymentProof);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${parent1Token}`);
    assert.equal(notifRes.status, 200);
    assert.ok(
      notifRes.body.notifications.some(
        (n) => n.title === 'Paid Receipt Sent by Admin' && n.message.includes(approveRes.body.payment.receiptNumber)
      )
    );
  });

  it('13. Ethiopian Calendar: 13th month (Pagume) invoice & accurate E.C. date conversion', async () => {
    const et = gregorianToEthiopian(new Date(Date.UTC(2026, 11, 18)));
    assert.equal(et.year, 2019);
    assert.equal(et.month, 4);
    assert.equal(et.day, 9);
    assert.equal(et.monthName, 'Tahsas');

    const back = ethiopianToGregorian(2019, 4, 9);
    assert.equal(back.toISOString().slice(0, 10), '2026-12-18');
    assert.equal(getDaysInEthiopianMonth(2018, 13), 5);
    assert.equal(getDaysInEthiopianMonth(2019, 13), 6);

    const pagumeRes = await request(app)
      .post('/api/invoices/generate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ month: 13, year: 2019, studentIds: [student1Id] });
    assert.equal(pagumeRes.status, 201);
    assert.equal(pagumeRes.body.invoices[0].month, 13);
    assert.equal(pagumeRes.body.invoices[0].year, 2019);
  });

  it('14. Admin updates public contact info & non-admins are forbidden (403)', async () => {
    const initialRes = await request(app).get('/api/settings/contact');
    assert.equal(initialRes.status, 200);
    assert.ok(initialRes.body.contact.phone);

    const forbiddenRes = await request(app)
      .put('/api/settings/contact')
      .set('Authorization', `Bearer ${parent1Token}`)
      .send({
        campusLocation: 'Hack St',
        phone: '+251900000000',
        email: 'hack@alifkg.com',
        officeHours: '24/7',
      });
    assert.equal(forbiddenRes.status, 403);

    const updateRes = await request(app)
      .put('/api/settings/contact')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        campusLocation: 'Kazanchis, Addis Ababa, Ethiopia',
        campusLocationAm: 'ካዛንቺስ፣ አዲስ አበባ፣ ኢትዮጵያ',
        phone: '+251911223344',
        email: 'info@alifkg.com',
        officeHours: 'Mon – Fri, 7:30 AM – 5:00 PM',
        officeHoursAm: 'ከሰኞ – ዓርብ፣ ከ1:30 – 11:00',
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.contact.phone, '+251911223344');

    const publicAfter = await request(app).get('/api/settings/contact');
    assert.equal(publicAfter.status, 200);
    assert.equal(publicAfter.body.contact.campusLocation, 'Kazanchis, Addis Ababa, Ethiopia');
    assert.equal(publicAfter.body.contact.email, 'info@alifkg.com');
  });

  it('15. Admin adds & deletes student gallery photos for the public home page', async () => {
    const emptyRes = await request(app).get('/api/gallery');
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyRes.body.images.length, 0);

    const forbidden = await request(app)
      .post('/api/gallery')
      .set('Authorization', `Bearer ${parent1Token}`)
      .attach('image', Buffer.from('fake-img'), {
        filename: 'student.png',
        contentType: 'image/png',
      });
    assert.equal(forbidden.status, 403);

    const uploadRes = await request(app)
      .post('/api/gallery')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'KG-1 Art Day')
      .field('titleAm', 'የKG-1 የሥዕል ቀን')
      .attach('image', Buffer.from('fake-png-bytes'), {
        filename: 'art-day.png',
        contentType: 'image/png',
      });
    assert.equal(uploadRes.status, 201);
    assert.ok(uploadRes.body.image.imageUrl.startsWith('/uploads/gallery/'));

    const listRes = await request(app).get('/api/gallery');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.images.length, 1);
    assert.equal(listRes.body.images[0].title, 'KG-1 Art Day');

    const delRes = await request(app)
      .delete(`/api/gallery/${uploadRes.body.image._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.status, 200);

    const afterDel = await request(app).get('/api/gallery');
    assert.equal(afterDel.body.images.length, 0);
  });

  it('16. Root & API health endpoints respond for separate deployment health checks', async () => {
    const rootRes = await request(app).get('/');
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.body.status, 'ok');

    const healthRes = await request(app).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.status, 'ok');
  });
});
