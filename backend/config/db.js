// ---------------------------------------------------------------------------
// MongoDB connection helper.
// Retries a few times so the API can start while the database container is
// still booting (common with docker compose).
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

async function connectDB(uri, retries = 15, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      // serverSelectionTimeoutMS keeps each attempt short.
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      console.log(`[db] Connected to MongoDB database "${mongoose.connection.name}"`);
      return;
    } catch (err) {
      console.error(`[db] Attempt ${attempt}/${retries} failed: ${err.message}`);
      if (attempt === retries) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = connectDB;
