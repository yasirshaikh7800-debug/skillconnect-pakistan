// ---------------------------------------------------------------------------
// Exam result for a student. Totals, percentage and grade are calculated in
// the controller so the stored data stays simple.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    exam: { type: String, required: true }, // e.g. "Term 1 2026"
    subjects: [
      {
        _id: false,
        subject: { type: String, required: true },
        totalMarks: { type: Number, required: true },
        obtainedMarks: { type: Number, required: true },
      },
    ],
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

resultSchema.index({ student: 1, exam: 1 }, { unique: true });

module.exports = mongoose.model('Result', resultSchema);
