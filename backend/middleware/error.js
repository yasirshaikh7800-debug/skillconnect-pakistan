// ---------------------------------------------------------------------------
// Shared error handling for the API.
// ---------------------------------------------------------------------------

// Any unknown /api/* route returns JSON instead of the HTML page.
function notFound(req, res) {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler: turns thrown errors into a JSON response.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('[api error]', err.message);

  // Mongoose validation errors become 400s with a readable message.
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first ? first.message : 'Invalid data.' });
  }
  // Duplicate key (e.g. application number already exists).
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That record already exists.' });
  }

  const status = err.status || 500;
  return res.status(status).json({
    message: status === 500 ? 'Something went wrong on the server.' : err.message,
  });
}

module.exports = { notFound, errorHandler };
