// ---------------------------------------------------------------------------
// WhatsApp messages via Twilio.
//
// Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_WHATSAPP_FROM in the
// environment to send real messages. When they are missing the message is
// written to the server log instead ("simulated"), so the fee reminder job and
// the payment flow still work in a development setup.
// ---------------------------------------------------------------------------
const SCHOOL_NAME = 'Sunrise Public School';

function isConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_FROM
  );
}

// Convert a local number like "0300-1234567" to the E.164 format WhatsApp
// expects ("+923001234567"). Numbers that already carry a country code are
// left alone.
function toWhatsAppNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) return `+92${digits.slice(1)}`;
  return `+${digits}`;
}

// UPI payment link used in reminders and on the payment page.
function buildUpiLink(amount) {
  const pa = process.env.SCHOOL_UPI_ID || 'school@upi';
  const pn = encodeURIComponent(process.env.SCHOOL_UPI_NAME || SCHOOL_NAME);
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${pn}&am=${Number(amount) || 0}&cu=INR`;
}

// Send one WhatsApp message. Never throws: the caller gets a result object so
// a messaging failure cannot break a payment.
async function sendWhatsApp(to, body) {
  const number = toWhatsAppNumber(to);

  if (!number) {
    return { sent: false, simulated: false, reason: 'No parent phone number on record.' };
  }

  if (!isConfigured()) {
    console.log(`[whatsapp:simulated] to=${number} :: ${body}`);
    return { sent: false, simulated: true, reason: 'Twilio credentials are not configured.' };
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM.replace(/^whatsapp:/i, '');

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: `whatsapp:${number}`,
          From: `whatsapp:${from}`,
          Body: body,
        }),
      }
    );

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const reason = (data && data.message) || `Twilio rejected the message (${response.status}).`;
      console.error(`[whatsapp] send failed to ${number}: ${reason}`);
      return { sent: false, simulated: false, reason };
    }

    console.log(`[whatsapp] sent to ${number} (sid ${data.sid})`);
    return { sent: true, simulated: false, sid: data.sid };
  } catch (err) {
    console.error(`[whatsapp] send failed to ${number}: ${err.message}`);
    return { sent: false, simulated: false, reason: err.message };
  }
}

module.exports = { isConfigured, sendWhatsApp, buildUpiLink, toWhatsAppNumber };
