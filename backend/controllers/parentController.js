// ---------------------------------------------------------------------------
// Parent portal controller.
// Every handler reads the logged-in student's id from the JWT (req.user.id),
// so a parent can only ever see their own child's data.
// ---------------------------------------------------------------------------
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const Result = require('../models/Result');
const { receiptUrl } = require('../utils/publicUrl');

// Load the student linked to the current token.
async function currentStudent(req) {
  const student = await Student.findById(req.user.id).lean();
  if (!student) {
    const err = new Error('Student record not found.');
    err.status = 404;
    throw err;
  }
  return student;
}

// Only expose fields the portal needs.
function publicStudent(student) {
  return {
    applicationNumber: student.applicationNumber,
    name: student.name,
    className: student.className,
    section: student.section,
    rollNo: student.rollNo,
    parentName: student.parentName,
    parentPhone: student.parentPhone,
    admissionDate: student.admissionDate,
    status: student.status,
  };
}

// Grade bands used on the result card.
function gradeFor(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
}

// GET /api/parent/profile
exports.profile = async (req, res, next) => {
  try {
    res.json(publicStudent(await currentStudent(req)));
  } catch (err) {
    next(err);
  }
};

// GET /api/parent/fees -> vouchers plus a paid/due summary
exports.fees = async (req, res, next) => {
  try {
    const student = await currentStudent(req);
    const fees = await Fee.find({ student: student._id }).sort({ dueDate: -1 }).lean();

    const total = fees.reduce((sum, fee) => sum + fee.amount, 0);
    const paid = fees
      .filter((fee) => fee.status === 'paid')
      .reduce((sum, fee) => sum + fee.amount, 0);

    res.json({
      student: publicStudent(student),
      // Include a link to the PDF receipt for paid vouchers.
      fees: fees.map((fee) => ({ ...fee, receiptUrl: receiptUrl(fee.receiptFile) })),
      summary: { total, paid, due: total - paid },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/parent/attendance -> recent records plus a percentage summary
exports.attendance = async (req, res, next) => {
  try {
    const student = await currentStudent(req);
    const records = await Attendance.find({ student: student._id })
      .sort({ date: -1 })
      .limit(60)
      .lean();

    const present = records.filter((row) => row.status === 'present').length;
    const absent = records.filter((row) => row.status === 'absent').length;
    const leave = records.filter((row) => row.status === 'leave').length;
    const percentage = records.length ? Math.round((present / records.length) * 1000) / 10 : 0;

    res.json({
      student: publicStudent(student),
      records,
      summary: { total: records.length, present, absent, leave, percentage },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/parent/results -> exam results with totals, percentage and grade
exports.results = async (req, res, next) => {
  try {
    const student = await currentStudent(req);
    const results = await Result.find({ student: student._id, published: true })
      .sort({ createdAt: -1 })
      .lean();

    const withTotals = results.map((result) => {
      const totalMarks = result.subjects.reduce((sum, s) => sum + s.totalMarks, 0);
      const obtained = result.subjects.reduce((sum, s) => sum + s.obtainedMarks, 0);
      const percentage = totalMarks ? Math.round((obtained / totalMarks) * 1000) / 10 : 0;
      return { ...result, totalMarks, obtained, percentage, grade: gradeFor(percentage) };
    });

    res.json({ student: publicStudent(student), results: withTotals });
  } catch (err) {
    next(err);
  }
};
