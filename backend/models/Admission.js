// ---------------------------------------------------------------------------
// Admission application submitted from the public website.
// When an admin approves it, a Student record is created automatically.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema(
  {
    applicationNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    applicantName: { type: String, required: true, trim: true },
    dateOfBirth: { type: Date },
    className: { type: String, required: true, trim: true },
    parentName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true },
    previousSchool: { type: String, trim: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admission', admissionSchema);
