// ---------------------------------------------------------------------------
// Admission routes: the public form plus admin review actions.
// ---------------------------------------------------------------------------
const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const admissionController = require('../controllers/admissionController');

const router = express.Router();

// Public: submit an application.
router.post('/', admissionController.create);

// Admin: review applications.
router.get('/', authenticate, requireRole('admin'), admissionController.list);
router.patch('/:id/status', authenticate, requireRole('admin'), admissionController.updateStatus);

module.exports = router;
