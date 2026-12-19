// ---------------------------------------------------------------------------
// Fees controller.
//
//   POST /api/fees/add      admin only - create a fee voucher
//   GET  /api/fees          admin only - recent vouchers for the dashboard
//   GET  /api/fees/:appNo   public    - fee status for a parent
//   POST /api/fees/pay      parent/admin (manual) or Razorpay (verified)
//
// Marking a voucher paid generates the PDF receipt and sends the receipt link
// on WhatsApp.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const { generateReceipt } = require('../services/receipt');
const { sendWhatsApp } = require('../services/whatsapp');
const razorpay = require('../services/razorpay');
const { receiptUrl } = require('../utils/publicUrl');

const SCHOOL_NAME = 'Sunrise Public School';

// "Dec 2026" label for a due date (stored as the voucher month).
const monthLabel = (date) =>
  date.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

// Shape a voucher for the API.
function publicFee(fee) {
  return {
    id: fee._id,
    applicationNumber: fee.applicationNumber,
    studentName: fee.studentName,
    className: fee.className,
    month: fee.month,
    amount: fee.amount,
    status: fee.status,
    dueDate: fee.dueDate,
    paidAt: fee.paidAt,
    transactionId: fee.transactionId,
    paymentMethod: fee.paymentMethod,
    receiptUrl: receiptUrl(fee.receiptFile),
  };
}

// POST /api/fees/add  { applicationNumber, studentName, className, amount, dueDate,
//                       month?, parentName?, parentPhone? }
exports.add = async (req, res, next) => {
  try {
    const { applicationNumber, studentName, className, amount, dueDate, month } = req.body;

    if (!applicationNumber || !studentName || !className || !amount || !dueDate) {
      return res.status(400).json({
        message: 'Student name, application number, class, amount and due date are required.',
      });
    }

    const appNo = String(applicationNumber).trim().toUpperCase();
    const feeAmount = Number(amount);
    if (!Number.isFinite(feeAmount) || feeAmount <= 0) {
      return res.status(400).json({ message: 'Amount must be a number greater than zero.' });
    }

    const due = new Date(dueDate);
    if (Number.isNaN(due.getTime())) {
      return res.status(400).json({ message: 'Due date is not a valid date.' });
    }

    // Use the existing student record, or create one so the parent can also
    // use the portal. A phone number is needed for WhatsApp reminders.
    let student = await Student.findOne({ applicationNumber: appNo });
    if (!student) {
      if (!req.body.parentPhone) {
        return res.status(400).json({
          message:
            'This application number is new. Add the parent phone number so reminders can be sent.',
        });
      }
      student = await Student.create({
        applicationNumber: appNo,
        name: String(studentName).trim(),
        className: String(className).trim(),
        parentName: String(req.body.parentName || `Parent of ${studentName}`).trim(),
        parentPhone: String(req.body.parentPhone).trim(),
        admissionDate: new Date(),
        status: 'active',
      });
    }

    const monthName = month && String(month).trim() ? String(month).trim() : monthLabel(due);
    const existing = await Fee.findOne({ student: student._id, month: monthName });
    if (existing) {
      return res.status(409).json({
        message: `A fee for ${appNo} in ${monthName} already exists.`,
      });
    }

    const fee = await Fee.create({
      student: student._id,
      applicationNumber: appNo,
      studentName: String(studentName).trim(),
      className: String(className).trim(),
      month: monthName,
      amount: feeAmount,
      dueDate: due,
      status: 'unpaid',
    });

    return res.status(201).json({
      fee: publicFee(fee),
      student: {
        applicationNumber: student.applicationNumber,
        name: student.name,
        className: student.className,
      },
    });
  } catch (err) {
    return next(err);
  }
};

// GET /api/fees  -> recent vouchers for the admin dashboard
exports.list = async (req, res, next) => {
  try {
    const fees = await Fee.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('student', 'name applicationNumber className')
      .lean();

    res.json({
      fees: fees.map((fee) => ({
        ...publicFee(fee),
        studentName: fee.studentName || (fee.student && fee.student.name) || '-',
        applicationNumber:
          fee.applicationNumber || (fee.student && fee.student.applicationNumber) || '-',
        className: fee.className || (fee.student && fee.student.className) || '-',
      })),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/fees/:appNo -> student, vouchers and totals for the payment page
exports.getByAppNo = async (req, res, next) => {
  try {
    const appNo = String(req.params.appNo || '').trim().toUpperCase();
    const student = await Student.findOne({ applicationNumber: appNo }).lean();
    if (!student) {
      return res.status(404).json({ message: 'No student found for that application number.' });
    }

    const fees = await Fee.find({ student: student._id }).sort({ dueDate: -1 }).lean();
    const total = fees.reduce((sum, fee) => sum + fee.amount, 0);
    const paid = fees
      .filter((fee) => fee.status === 'paid')
      .reduce((sum, fee) => sum + fee.amount, 0);

    res.json({
      student: {
        name: student.name,
        applicationNumber: student.applicationNumber,
        className: student.className,
        section: student.section,
      },
      fees: fees.map(publicFee),
      summary: { total, paid, due: total - paid },
      upi: {
        pa: process.env.SCHOOL_UPI_ID || 'school@upi',
        pn: process.env.SCHOOL_UPI_NAME || SCHOOL_NAME,
      },
      razorpayEnabled: razorpay.isConfigured(),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/fees/pay
//   { feeId, method: 'manual', transactionId? }            -> parent/admin
//   { feeId, method: 'razorpay-order' }                    -> Razorpay order
//   { feeId, method: 'razorpay', razorpay_* fields }       -> verified payment
exports.pay = async (req, res, next) => {
  try {
    const { feeId, method = 'manual' } = req.body;

    if (!mongoose.isValidObjectId(feeId)) {
      return res.status(400).json({ message: 'A valid fee id is required.' });
    }

    const fee = await Fee.findById(feeId).populate('student', 'name parentPhone');
    if (!fee) {
      return res.status(404).json({ message: 'Fee voucher not found.' });
    }

    if (fee.status === 'paid') {
      return res.status(409).json({
        message: 'This fee is already marked as paid.',
        receiptUrl: receiptUrl(fee.receiptFile),
      });
    }

    // Step 1 of Razorpay: create an order for the checkout popup.
    if (method === 'razorpay-order') {
      if (!razorpay.isConfigured()) {
        return res.status(503).json({
          message:
            'Razorpay is not configured. Add the test keys, or use the manual payment confirmation.',
        });
      }
      const order = await razorpay.createOrder({
        amount: fee.amount,
        receipt: `fee-${fee._id}`,
        notes: { applicationNumber: fee.applicationNumber, month: fee.month },
      });
      return res.json({
        order: { id: order.id, amount: order.amount, currency: order.currency },
        keyId: process.env.RAZORPAY_KEY_ID,
      });
    }

    let transactionId;
    let paymentMethod;

    // Step 2 of Razorpay: verify the checkout signature.
    if (method === 'razorpay') {
      const ok = razorpay.verifySignature({
        orderId: req.body.razorpay_order_id,
        paymentId: req.body.razorpay_payment_id,
        signature: req.body.razorpay_signature,
      });
      if (!ok) {
        return res.status(400).json({ message: 'The payment could not be verified.' });
      }
      transactionId = String(req.body.razorpay_payment_id);
      paymentMethod = 'razorpay';
    } else {
      // Manual confirmation: the parent confirms their own child's voucher, an
      // admin can confirm any voucher.
      if (!req.user) {
        return res
          .status(401)
          .json({ message: 'Sign in as the parent or an admin to confirm a manual payment.' });
      }
      if (
        req.user.role === 'parent' &&
        String(fee.student ? fee.student._id : '') !== String(req.user.id)
      ) {
        return res
          .status(403)
          .json({ message: 'You can only confirm payment for your own child.' });
      }
      transactionId =
        String(req.body.transactionId || '').trim() ||
        `MAN-${Date.now().toString(36).toUpperCase()}`;
      paymentMethod = 'manual';
    }

    fee.status = 'paid';
    fee.paidAt = new Date();
    fee.transactionId = transactionId;
    fee.paymentMethod = paymentMethod;

    // Receipt generation must not lose a confirmed payment: log a failure and
    // keep the voucher paid.
    const receiptNumber = `RCPT-${Date.now().toString(36).toUpperCase()}`;
    try {
      const receipt = await generateReceipt({
        receiptNumber,
        studentName: fee.studentName,
        applicationNumber: fee.applicationNumber,
        className: fee.className,
        month: fee.month,
        amount: fee.amount,
        paidAt: fee.paidAt,
        transactionId,
        paymentMethod,
      });
      fee.receiptNumber = receipt.receiptNumber;
      fee.receiptFile = receipt.fileName;
    } catch (err) {
      console.error('[receipt] could not generate PDF:', err.message);
    }

    await fee.save();

    const pdfUrl = receiptUrl(fee.receiptFile);

    // Send the receipt link on WhatsApp after payment.
    const whatsapp = pdfUrl
      ? await sendWhatsApp(
          fee.student && fee.student.parentPhone,
          `Fee payment received: ${fee.studentName}'s fee of Rs.${fee.amount} for ${fee.month} has been paid. Receipt: ${pdfUrl}`
        )
      : { sent: false, simulated: false, reason: 'No receipt was generated.' };

    return res.json({ fee: publicFee(fee), receiptUrl: pdfUrl, whatsapp });
  } catch (err) {
    return next(err);
  }
};
