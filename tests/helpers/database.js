const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../../src/config/database');

// Deletes all data, so it only ever works on a test database
async function clearDatabase() {
  const { name, db } = mongoose.connection;
  if (!name?.endsWith('_test')) throw new Error(`Refusing to clear database "${name}"`);

  const collections = await db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

// Always disconnects, otherwise the test run would never end
async function cleanUpDatabase() {
  try {
    await clearDatabase();
  } finally {
    await disconnectDatabase();
  }
}

module.exports = { connectDatabase, clearDatabase, cleanUpDatabase };
