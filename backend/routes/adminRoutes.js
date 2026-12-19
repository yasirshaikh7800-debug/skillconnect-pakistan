// ---------------------------------------------------------------------------
// Admin-only routes.
// ---------------------------------------------------------------------------
const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/stats', adminController.stats);
router.get('/students', adminController.listStudents);

module.exports = router;
