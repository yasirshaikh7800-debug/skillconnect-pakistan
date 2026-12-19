// ---------------------------------------------------------------------------
// Fee routes.
//
// Adding and listing vouchers is admin-only. The status lookup is public so a
// parent can check dues with just the application number; paying requires
// either a signed-in parent/admin (manual confirmation) or a verified Razorpay
// signature.
// ---------------------------------------------------------------------------
const express = require('express');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const feeController = require('../controllers/feeController');

const router = express.Router();

router.post('/add', authenticate, requireRole('admin'), feeController.add);
router.get('/', authenticate, requireRole('admin'), feeController.list);
router.get('/:appNo', feeController.getByAppNo);
router.post('/pay', optionalAuth, feeController.pay);

module.exports = router;
