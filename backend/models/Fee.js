// ---------------------------------------------------------------------------
// Monthly fee voucher for a student.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    month: { type: String, required: true }, // e.g. "Nov 2026"
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['paid', 'unpaid'], default: 'unpaid' },
    dueDate: { type: Date, required: true },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

// One voucher per student per month.
feeSchema.index({ student: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Fee', feeSchema);
