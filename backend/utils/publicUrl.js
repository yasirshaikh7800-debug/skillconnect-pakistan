// ---------------------------------------------------------------------------
// Absolute URLs for generated files.
// In the sandbox PUBLIC_BASE_URL is built from the preview host; locally it
// falls back to http://localhost:<PORT>.
// ---------------------------------------------------------------------------
function publicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(
    /\/+$/,
    ''
  );
}

// Link to a receipt PDF served from /receipts.
function receiptUrl(fileName) {
  return fileName ? `${publicBaseUrl()}/receipts/${fileName}` : null;
}

module.exports = { publicBaseUrl, receiptUrl };
