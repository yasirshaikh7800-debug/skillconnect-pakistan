// ---------------------------------------------------------------------------
// Admin user (school staff). Passwords are stored as bcrypt hashes, never
// as plain text.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, default: 'School Administrator' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admin', adminSchema);
