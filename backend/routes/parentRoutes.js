// ---------------------------------------------------------------------------
// Parent portal routes. A valid parent token is required for every endpoint.
// ---------------------------------------------------------------------------
const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const parentController = require('../controllers/parentController');

const router = express.Router();

router.use(authenticate, requireRole('parent'));

router.get('/profile', parentController.profile);
router.get('/fees', parentController.fees);
router.get('/attendance', parentController.attendance);
router.get('/results', parentController.results);

module.exports = router;
