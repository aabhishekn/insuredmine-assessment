const mongoose = require('mongoose');

const SERVER_SELECTION_TIMEOUT_MS = 5000;

async function connectDatabase() {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
  });
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, disconnectDatabase };
