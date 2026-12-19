// ---------------------------------------------------------------------------
// Admin dashboard controller: headline numbers, student list and messages.
// All routes using these handlers are protected by requireRole('admin').
// ---------------------------------------------------------------------------
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const Admission = require('../models/Admission');
const ContactMessage = require('../models/ContactMessage');

// GET /api/admin/stats
exports.stats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const [students, pendingAdmissions, feeTotals, todayTotal, todayPresent, unreadMessages] =
      await Promise.all([
        Student.countDocuments({ status: 'active' }),
        Admission.countDocuments({ status: 'pending' }),
        Fee.aggregate([
          { $match: { status: 'paid', paidAt: { $gte: startOfMonth } } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]),
        Attendance.countDocuments({ date: { $gte: startOfDay, $lt: endOfDay } }),
        Attendance.countDocuments({
          date: { $gte: startOfDay, $lt: endOfDay },
          status: 'present',
        }),
        ContactMessage.countDocuments({ isRead: false }),
      ]);

    res.json({
      students,
      pendingAdmissions,
      feesCollectedThisMonth: feeTotals[0] ? feeTotals[0].total : 0,
      // null when no attendance has been marked yet today
      attendanceToday: todayTotal ? Math.round((todayPresent / todayTotal) * 100) : null,
      unreadMessages,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/students
exports.listStudents = async (req, res, next) => {
  try {
    const students = await Student.find()
      .select('applicationNumber name className section rollNo parentName parentPhone status admissionDate')
      .sort({ className: 1, rollNo: 1 })
      .lean();
    res.json({ students });
  } catch (err) {
    next(err);
  }
};
