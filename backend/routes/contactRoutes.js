// ---------------------------------------------------------------------------
// Contact routes: public form, admin inbox.
// ---------------------------------------------------------------------------
const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const contactController = require('../controllers/contactController');

const router = express.Router();

router.post('/', contactController.create);
router.get('/', authenticate, requireRole('admin'), contactController.list);

module.exports = router;
