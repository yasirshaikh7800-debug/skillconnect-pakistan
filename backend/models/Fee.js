// ---------------------------------------------------------------------------
// Monthly fee voucher for a student.
//
// A voucher is created by the school admin (student name, application number,
// class, amount, due date) and later marked paid either manually or through a
// Razorpay payment. Payment details and the generated PDF receipt are stored
// on the same document.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    // Denormalised so a voucher still reads correctly in the payment page even
    // if the student record is renamed later.
    applicationNumber: { type: String, required: true, trim: true, uppercase: true, index: true },
    studentName: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    month: { type: String, required: true }, // e.g. "Nov 2026"
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['paid', 'unpaid'], default: 'unpaid' },
    dueDate: { type: Date, required: true },
    paidAt: { type: Date },

    // Payment details (filled when the voucher is marked paid).
    transactionId: { type: String, trim: true },
    paymentMethod: { type: String, enum: ['manual', 'razorpay'] },

    // PDF receipt generated with pdfkit.
    receiptNumber: { type: String, trim: true },
    receiptFile: { type: String, trim: true },

    // Set by the daily reminder job so the same voucher is not messaged twice
    // in one day.
    lastReminderAt: { type: Date },
  },
  { timestamps: true }
);

// One voucher per student per month.
feeSchema.index({ student: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Fee', feeSchema);
