// ---------------------------------------------------------------------------
// Authentication helpers.
// Admin and parent logins both receive a signed JWT. Protected routes read it
// from the "Authorization: Bearer <token>" header.
// ---------------------------------------------------------------------------
const jwt = require('jsonwebtoken');

// Read the signing secret lazily so a missing value gives a clear error.
function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return secret;
}

// Create a token for a logged-in user. `payload` = { id, role, name }.
function signToken(payload) {
  return jwt.sign(payload, getSecret(), { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

// Reject the request unless a valid token is present, then expose req.user.
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }

  try {
    req.user = jwt.verify(token, getSecret());
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

// Like authenticate, but a missing/invalid token is not an error: req.user is
// simply left undefined. Used by the fee payment route, which allows a public
// Razorpay callback but needs the user for a manual confirmation.
function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (token) {
    try {
      req.user = jwt.verify(token, getSecret());
    } catch (_) {
      // Invalid token: continue as a guest.
    }
  }
  return next();
}

// Allow only the listed roles ("admin" or "parent"). Use after authenticate.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have access to this resource.' });
    }
    return next();
  };
}

module.exports = { authenticate, optionalAuth, requireRole, signToken };
