// ---------------------------------------------------------------------------
// Login controller: one endpoint for admins, one for parents.
// Both return a signed JWT that the frontend stores and sends back.
// ---------------------------------------------------------------------------
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Student = require('../models/Student');
const { signToken } = require('../middleware/auth');

// Keep only digits so "0300-1234567" and "+92 300 1234567" can be compared.
const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

// Compare two phone numbers, tolerating country-code prefixes.
function samePhone(a, b) {
  const x = digitsOnly(a);
  const y = digitsOnly(b);
  if (x.length < 7 || y.length < 7) return false;
  return x === y || x.slice(-10) === y.slice(-10);
}

// POST /api/auth/admin/login  { username, password }
exports.adminLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const admin = await Admin.findOne({ username: String(username).trim().toLowerCase() });
    // Compare against a dummy hash when the user does not exist so response
    // times do not reveal valid usernames.
    const hash = admin ? admin.passwordHash : '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
    const ok = await bcrypt.compare(String(password), hash);

    if (!admin || !ok) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const token = signToken({ id: admin._id.toString(), role: 'admin', name: admin.username });
    return res.json({ token, role: 'admin', name: admin.fullName || admin.username });
  } catch (err) {
    return next(err);
  }
};

// POST /api/auth/parent/login  { applicationNumber, phone }
exports.parentLogin = async (req, res, next) => {
  try {
    const { applicationNumber, phone } = req.body;

    if (!applicationNumber || !phone) {
      return res.status(400).json({ message: 'Application number and phone number are required.' });
    }

    const student = await Student.findOne({
      applicationNumber: String(applicationNumber).trim().toUpperCase(),
    });

    // Same generic message for "no such student" and "wrong phone".
    if (!student || !samePhone(student.parentPhone, phone)) {
      return res
        .status(401)
        .json({ message: 'No student found for that application number and phone number.' });
    }

    const token = signToken({ id: student._id.toString(), role: 'parent', name: student.name });
    return res.json({ token, role: 'parent', name: student.name });
  } catch (err) {
    return next(err);
  }
};
