// ---------------------------------------------------------------------------
// Minimal Razorpay integration (test mode friendly).
//
// Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from the Razorpay dashboard to
// enable online card/UPI payments. Without them the payment page falls back to
// the manual "I have paid" confirmation.
// ---------------------------------------------------------------------------
const crypto = require('crypto');

function isConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

// Create a Razorpay order. Amount is in rupees; Razorpay expects paise.
async function createOrder({ amount, receipt, notes }) {
  const auth = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
  ).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: Math.round(Number(amount) * 100),
      currency: 'INR',
      receipt,
      notes,
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const err = new Error(
      (data && data.error && data.error.description) || 'Could not create a Razorpay order.'
    );
    err.status = 502;
    throw err;
  }
  return data;
}

// Check the checkout signature returned by Razorpay after a payment.
function verifySignature({ orderId, paymentId, signature }) {
  if (!isConfigured() || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
  } catch (_) {
    return false;
  }
}

module.exports = { isConfigured, createOrder, verifySignature };
