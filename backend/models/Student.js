// ---------------------------------------------------------------------------
// Student record. A student is also the parent's portal account:
// the parent signs in with `applicationNumber` + `parentPhone`.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    applicationNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    section: { type: String, trim: true, default: 'A' },
    rollNo: { type: String, trim: true, default: '' },
    parentName: { type: String, required: true, trim: true },
    parentPhone: { type: String, required: true, trim: true },
    admissionDate: { type: Date, default: Date.now },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);
