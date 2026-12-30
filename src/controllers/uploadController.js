const fs = require('node:fs/promises');
const path = require('node:path');
const { runImportInWorker } = require('../services/import/importRunner');
const HttpError = require('../utils/HttpError');

async function uploadPolicies(req, res) {
  if (!req.file) throw new HttpError(400, 'Send a file in the "file" field');

  const { path: filePath, originalname } = req.file;
  const extension = path.extname(originalname).toLowerCase();

  try {
    res.json(await runImportInWorker(filePath, extension));
  } finally {
    await fs.rm(filePath, { force: true });
  }
}

module.exports = { uploadPolicies };
