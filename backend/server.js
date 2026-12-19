// ---------------------------------------------------------------------------
// Sunrise Public School - API server
//
// One Express process does two jobs:
//   1. Serves the JSON API under /api/*
//   2. Serves the static website from ../frontend
// Running both on the same origin keeps cookies, fetch calls and links simple.
// ---------------------------------------------------------------------------
require('dotenv').config();

const path = require('path');
const express = require('express');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const parentRoutes = require('./routes/parentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const admissionRoutes = require('./routes/admissionRoutes');
const contactRoutes = require('./routes/contactRoutes');
const feeRoutes = require('./routes/feeRoutes');
const { startFeeReminderJob } = require('./jobs/feeReminderJob');
const { notFound, errorHandler } = require('./middleware/error');

const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

// Login tokens cannot be signed without a secret, so fail fast with a clear
// message instead of breaking later on the login screen.
if (!process.env.JWT_SECRET) {
  console.error('[startup] JWT_SECRET is missing. Set it in the environment before starting the API.');
  process.exit(1);
}

const app = express();

// Parse JSON and form bodies.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Small request log to follow what the frontend calls.
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

// --- API routes ------------------------------------------------------------
app.get('/api/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use('/api/auth', authRoutes);
app.use('/api/parent', parentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/fees', feeRoutes);

// Unknown /api/* paths return JSON, never the HTML site.
app.use('/api', notFound);

// --- Generated PDF fee receipts --------------------------------------------
// The folder is created on demand by the receipt service. The random file name
// acts as the shareable link sent to parents on WhatsApp.
app.use('/receipts', express.static(path.join(__dirname, 'receipts')));

// --- Static frontend -------------------------------------------------------
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir, { extensions: ['html'] }));

// Friendly 404 for any other path.
app.use((_req, res) => {
  res
    .status(404)
    .type('html')
    .send('<h1>Page not found</h1><p><a href="/">Back to Sunrise Public School</a></p>');
});

// Central error handler must be registered last.
app.use(errorHandler);

// --- Start -----------------------------------------------------------------
connectDB(MONGODB_URI)
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[server] School website running on http://0.0.0.0:${PORT}`);
      // Daily 9 AM WhatsApp fee reminders.
      startFeeReminderJob();
    });
  })
  .catch((err) => {
    console.error('[startup] Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
