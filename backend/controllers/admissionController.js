// ---------------------------------------------------------------------------
// Admission controller.
// - create: public form on admission.html
// - list / updateStatus: admin only
// Approving an application creates the Student record that unlocks the
// parent portal, so the family can sign in with the application number.
// ---------------------------------------------------------------------------
const Admission = require('../models/Admission');
const Student = require('../models/Student');

// Build a readable application number such as ADM-2026-4821.
function makeApplicationNumber() {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ADM-${year}-${random}`;
}

// POST /api/admissions
exports.create = async (req, res, next) => {
  try {
    const { applicantName, dateOfBirth, className, parentName, phone, email, address, previousSchool } =
      req.body;

    if (!applicantName || !className || !parentName || !phone) {
      return res
        .status(400)
        .json({ message: 'Student name, class, parent name and phone are required.' });
    }

    // Retry a few times in the rare case the random number is taken.
    let applicationNumber = makeApplicationNumber();
    for (let i = 0; i < 5 && (await Admission.exists({ applicationNumber })); i += 1) {
      applicationNumber = makeApplicationNumber();
    }

    const admission = await Admission.create({
      applicationNumber,
      applicantName,
      dateOfBirth: dateOfBirth || undefined,
      className,
      parentName,
      phone,
      email,
      address,
      previousSchool,
    });

    res.status(201).json({
      message: 'Application received. Keep your application number safe.',
      applicationNumber: admission.applicationNumber,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admissions  (admin)
exports.list = async (req, res, next) => {
  try {
    const admissions = await Admission.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ admissions });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admissions/:id/status  { status: 'approved' | 'rejected' | 'pending' }
exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved, rejected or pending.' });
    }

    const admission = await Admission.findByIdAndUpdate(
      req.params.id,
      { status, reviewedAt: status === 'pending' ? undefined : new Date() },
      { new: true }
    );
    if (!admission) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    // Approval also enrols the student, which activates the parent portal login.
    let studentCreated = false;
    if (status === 'approved') {
      const existing = await Student.findOne({ applicationNumber: admission.applicationNumber });
      if (!existing) {
        const classSize = await Student.countDocuments({ className: admission.className });
        await Student.create({
          applicationNumber: admission.applicationNumber,
          name: admission.applicantName,
          className: admission.className,
          section: 'A',
          rollNo: String(classSize + 1),
          parentName: admission.parentName,
          parentPhone: admission.phone,
          admissionDate: new Date(),
        });
        studentCreated = true;
      }
    }

    res.json({ admission, studentCreated });
  } catch (err) {
    next(err);
  }
};
