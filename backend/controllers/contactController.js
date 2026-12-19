// ---------------------------------------------------------------------------
// Contact form controller.
// ---------------------------------------------------------------------------
const ContactMessage = require('../models/ContactMessage');

// POST /api/contact  (public)
exports.create = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !message) {
      return res.status(400).json({ message: 'Name and message are required.' });
    }

    await ContactMessage.create({ name, email, subject, message });
    res.status(201).json({ message: 'Thank you! Your message has been sent to the school office.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/contact  (admin) -> newest 100 messages
exports.list = async (req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
};
