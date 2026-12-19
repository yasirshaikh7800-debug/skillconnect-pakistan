// ---------------------------------------------------------------------------
// Seed script - run with `npm run seed`.
// Creates the demo admin, two demo students with fees, attendance and results.
// Safe to run repeatedly: every write is an upsert.
// ---------------------------------------------------------------------------
require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const Admin = require('./models/Admin');
const Student = require('./models/Student');
const Fee = require('./models/Fee');
const Attendance = require('./models/Attendance');
const Result = require('./models/Result');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';
const ADMIN_USERNAME = (process.env.SEED_ADMIN_USERNAME || 'admin').toLowerCase();
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

// Demo families. The first one is shown on the parent login page as a hint.
const STUDENTS = [
  {
    applicationNumber: 'A-2024-001',
    name: 'Ali Raza',
    className: 'Class 5',
    section: 'A',
    rollNo: '12',
    parentName: 'Ahmed Raza',
    parentPhone: '0300-1234567',
    admissionDate: new Date('2024-04-08'),
    monthlyFee: 4500,
    marks: [88, 92, 85, 78, 90, 80],
  },
  {
    applicationNumber: 'A-2024-002',
    name: 'Fatima Khan',
    className: 'Class 7',
    section: 'B',
    rollNo: '07',
    parentName: 'Sana Khan',
    parentPhone: '0321-9876543',
    admissionDate: new Date('2024-04-10'),
    monthlyFee: 5200,
    marks: [95, 97, 92, 88, 94, 90],
  },
];

const SUBJECTS = ['English', 'Mathematics', 'Science', 'Urdu', 'Islamiat', 'Social Studies'];

// "Nov 2026" style label for a date.
const monthLabel = (date) =>
  date.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

// The last `count` school days (Mon-Sat, Sunday off), newest first, as UTC
// midnight dates.
function lastSchoolDays(count) {
  const days = [];
  const cursor = new Date();
  while (days.length < count) {
    const day = cursor.getUTCDay();
    if (day !== 0) {
      days.push(new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate())));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return days;
}

async function seed() {
  await connectDB(MONGODB_URI);

  // 1. Demo admin account (bcrypt hash, never plain text).
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await Admin.findOneAndUpdate(
    { username: ADMIN_USERNAME },
    { username: ADMIN_USERNAME, passwordHash, fullName: 'School Administrator' },
    { upsert: true, new: true }
  );
  console.log(`[seed] Admin ready -> username "${ADMIN_USERNAME}"`);

  const today = new Date();
  const schoolDays = lastSchoolDays(40);

  for (const demo of STUDENTS) {
    // 2. Student record (also the parent portal login).
    const student = await Student.findOneAndUpdate(
      { applicationNumber: demo.applicationNumber },
      {
        applicationNumber: demo.applicationNumber,
        name: demo.name,
        className: demo.className,
        section: demo.section,
        rollNo: demo.rollNo,
        parentName: demo.parentName,
        parentPhone: demo.parentPhone,
        admissionDate: demo.admissionDate,
        status: 'active',
      },
      { upsert: true, new: true }
    );

    // 3. Fee vouchers for the previous two months and the current month.
    for (let offset = 2; offset >= 0; offset -= 1) {
      const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - offset, 1));
      const dueDate = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth(), 5));
      // Older months are paid; the current month is unpaid for the first
      // student and paid for the second, so the dashboard shows both states.
      const isPaid = offset > 0 || demo.applicationNumber === 'A-2024-002';
      const month = monthLabel(monthStart);

      await Fee.findOneAndUpdate(
        { student: student._id, month },
        {
          student: student._id,
          applicationNumber: demo.applicationNumber,
          studentName: demo.name,
          className: demo.className,
          month,
          amount: demo.monthlyFee,
          status: isPaid ? 'paid' : 'unpaid',
          dueDate,
          paidAt: isPaid ? new Date(dueDate.getTime() + 3 * 24 * 60 * 60 * 1000) : undefined,
        },
        { upsert: true }
      );
    }

    // 4. Attendance for the last 40 school days.
    for (let i = 0; i < schoolDays.length; i += 1) {
      const status = i % 13 === 5 ? 'absent' : i % 19 === 11 ? 'leave' : 'present';
      await Attendance.findOneAndUpdate(
        { student: student._id, date: schoolDays[i] },
        { student: student._id, date: schoolDays[i], status },
        { upsert: true }
      );
    }

    // 5. One published exam result.
    await Result.findOneAndUpdate(
      { student: student._id, exam: `Term 1 ${today.getUTCFullYear()}` },
      {
        student: student._id,
        exam: `Term 1 ${today.getUTCFullYear()}`,
        published: true,
        subjects: SUBJECTS.map((subject, index) => ({
          subject,
          totalMarks: 100,
          obtainedMarks: demo.marks[index],
        })),
      },
      { upsert: true }
    );

    console.log(
      `[seed] Student ${demo.applicationNumber} (${demo.name}) with fees, attendance and results`
    );
  }

  console.log('[seed] Done.');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
