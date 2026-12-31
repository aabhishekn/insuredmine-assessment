const { parentPort, workerData } = require('node:worker_threads');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { readSheetRows } = require('../services/import/sheetReader');
const { importRows } = require('../services/import/importService');

async function runImport() {
  const { filePath, extension } = workerData;
  const rows = await readSheetRows(filePath, extension);

  // A worker cannot share the main thread's connection, so it opens its own
  await connectDatabase();
  try {
    parentPort.postMessage({ result: await importRows(rows) });
  } finally {
    await disconnectDatabase();
  }
}

runImport();
