// ---------------------------------------------------------------------------
// Login routes (public).
// ---------------------------------------------------------------------------
const express = require('express');
const { adminLogin, parentLogin } = require('../controllers/authController');

const router = express.Router();

router.post('/admin/login', adminLogin);
router.post('/parent/login', parentLogin);

module.exports = router;
