// ---------------------------------------------------------------------------
// Daily fee reminder job (node-cron).
//
// Every day at 09:00 (Asia/Karachi by default) it finds unpaid vouchers whose
// due date is today or exactly three days from today, and sends the parent a
// WhatsApp reminder with the UPI payment link.
//
// Run it once by hand with:  npm run remind
// ---------------------------------------------------------------------------
const cron = require('node-cron');
const mongoose = require('mongoose');
const Fee = require('../models/Fee');
// Register the Student model so populate('student') works in the manual run.
require('../models/Student');
const { sendWhatsApp, buildUpiLink } = require('../services/whatsapp');

const TIMEZONE = process.env.CRON_TIMEZONE || 'Asia/Karachi';
const DAY_MS = 24 * 60 * 60 * 1000;

// UTC midnight of a date - due dates are stored as UTC midnight by the seed
// and the admin form.
function startOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function formatDueDate(value) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// The exact reminder text requested for this module.
function buildReminder(fee) {
  return `Fee reminder: ${fee.studentName}'s fee of Rs.${fee.amount} is due on ${formatDueDate(
    fee.dueDate
  )}. Pay now: ${buildUpiLink(fee.amount)}`;
}

// Find and remind. Returns a summary so it can be checked from the logs.
async function runFeeReminders(now = new Date()) {
  const today = startOfUtcDay(now);
  const tomorrow = new Date(today.getTime() + DAY_MS);
  const inThreeDays = new Date(today.getTime() + 3 * DAY_MS);
  const inFourDays = new Date(today.getTime() + 4 * DAY_MS);

  const fees = await Fee.find({
    status: 'unpaid',
    $or: [
      { dueDate: { $gte: today, $lt: tomorrow } },
      { dueDate: { $gte: inThreeDays, $lt: inFourDays } },
    ],
  })
    .populate('student', 'name parentPhone')
    .lean();

  const summary = { checked: fees.length, sent: 0, simulated: 0, skipped: 0, failed: 0 };

  for (const fee of fees) {
    // Never message the same voucher twice within 20 hours.
    if (fee.lastReminderAt && now - new Date(fee.lastReminderAt) < 20 * 60 * 60 * 1000) {
      summary.skipped += 1;
      continue;
    }

    const studentName = fee.studentName || (fee.student && fee.student.name) || 'Student';
    const phone = fee.student && fee.student.parentPhone;
    const result = await sendWhatsApp(phone, buildReminder({ ...fee, studentName }));

    if (result.sent) summary.sent += 1;
    else if (result.simulated) summary.simulated += 1;
    else if (!phone) summary.skipped += 1;
    else summary.failed += 1;

    if (result.sent || result.simulated) {
      await Fee.updateOne({ _id: fee._id }, { lastReminderAt: now });
    }
  }

  console.log(
    `[fee-reminders] checked=${summary.checked} sent=${summary.sent} simulated=${summary.simulated} skipped=${summary.skipped} failed=${summary.failed}`
  );
  return summary;
}

// Register the daily 9 AM schedule. Called once from server.js.
function startFeeReminderJob() {
  cron.schedule(
    '0 9 * * *',
    () => {
      runFeeReminders().catch((err) => console.error('[fee-reminders] failed:', err.message));
    },
    { timezone: TIMEZONE }
  );
  console.log(`[fee-reminders] Scheduled daily at 09:00 (${TIMEZONE})`);
}

module.exports = { runFeeReminders, startFeeReminderJob };

// Manual run: `npm run remind` (also used to test the job).
if (require.main === module) {
  require('dotenv').config();
  const connectDB = require('../config/db');

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';
  connectDB(uri)
    .then(async () => {
      await runFeeReminders();
      await mongoose.disconnect();
    })
    .catch(async (err) => {
      console.error('[fee-reminders] failed:', err.message);
      await mongoose.disconnect();
      process.exit(1);
    });
}
