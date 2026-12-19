// ---------------------------------------------------------------------------
// PDF fee receipt (pdfkit).
//
// Writes an A4 receipt to backend/receipts/ and returns the file name. The
// Express server exposes that folder at /receipts/<file>.pdf, so the link can
// be opened in the browser and sent on WhatsApp.
// ---------------------------------------------------------------------------
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const RECEIPT_DIR = path.join(__dirname, '..', 'receipts');
const SCHOOL_NAME = 'Sunrise Public School';
const SCHOOL_ADDRESS = '12-A, Model Town, Lahore  |  +92 42 111 222 333';

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Generate the receipt. Resolves with { fileName, filePath, receiptNumber }.
function generateReceipt({
  receiptNumber,
  studentName,
  applicationNumber,
  className,
  month,
  amount,
  paidAt,
  transactionId,
  paymentMethod,
}) {
  fs.mkdirSync(RECEIPT_DIR, { recursive: true });

  const fileName = `receipt-${receiptNumber}.pdf`;
  const filePath = path.join(RECEIPT_DIR, fileName);
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  // --- Header --------------------------------------------------------------
  doc.fillColor('#0d4b8f').fontSize(22).font('Helvetica-Bold').text(SCHOOL_NAME, { align: 'center' });
  doc.moveDown(0.2);
  doc.fillColor('#555555').fontSize(10).font('Helvetica').text(SCHOOL_ADDRESS, { align: 'center' });
  doc.moveDown(1);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1.5).strokeColor('#0d4b8f').stroke();
  doc.moveDown(1);

  doc.fillColor('#111111').fontSize(16).font('Helvetica-Bold').text('FEE PAYMENT RECEIPT', { align: 'center' });
  doc.moveDown(0.4);
  doc.fontSize(9).font('Helvetica').fillColor('#555555').text(`Receipt No: ${receiptNumber}`, { align: 'center' });
  doc.moveDown(1.4);

  // --- Student / payment details ------------------------------------------
  const rows = [
    ['Student name', studentName],
    ['Application no', applicationNumber],
    ['Class', className],
    ['Fee month', month],
    ['Amount paid', `Rs. ${new Intl.NumberFormat('en-PK').format(Number(amount) || 0)}`],
    ['Payment date', formatDate(paidAt)],
    ['Transaction ID', transactionId],
    ['Payment method', paymentMethod === 'razorpay' ? 'Razorpay (online)' : 'Manual / UPI'],
  ];

  const startY = doc.y;
  const labelX = 70;
  const valueX = 260;
  let y = startY;

  rows.forEach(([label, value], index) => {
    if (index % 2 === 0) {
      doc.rect(50, y - 5, 495, 24).fill('#f4f8fd');
    }
    doc.fillColor('#33415c').fontSize(10).font('Helvetica-Bold').text(label, labelX, y);
    doc.fillColor('#111111').font('Helvetica').text(String(value || '-'), valueX, y);
    y += 24;
  });

  doc.moveTo(50, y + 8).lineTo(545, y + 8).lineWidth(1).strokeColor('#c9d6e8').stroke();
  doc.moveDown(2.2);

  doc
    .fillColor('#0d4b8f')
    .fontSize(13)
    .font('Helvetica-Bold')
    .text(`Total received: Rs. ${new Intl.NumberFormat('en-PK').format(Number(amount) || 0)}`, 70, y + 26);

  // --- PAID stamp ----------------------------------------------------------
  doc.save();
  doc.translate(400, y + 95).rotate(-18);
  doc.lineWidth(3).strokeColor('#1a7f37').roundedRect(-62, -24, 124, 48, 6).stroke();
  doc.fillColor('#1a7f37').fontSize(26).font('Helvetica-Bold').text('PAID', -62, -13, { width: 124, align: 'center' });
  doc.restore();

  // --- Footer --------------------------------------------------------------
  doc
    .fillColor('#666666')
    .fontSize(9)
    .font('Helvetica')
    .text(
      'This is a computer-generated receipt and does not require a signature. Thank you for your payment.',
      50,
      720,
      { align: 'center', width: 495 }
    );

  doc.end();

  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve({ fileName, filePath, receiptNumber }));
    stream.on('error', reject);
  });
}

module.exports = { generateReceipt, RECEIPT_DIR };
