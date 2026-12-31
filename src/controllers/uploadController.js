const fs = require('node:fs/promises');
const path = require('node:path');
const { runImportInWorker } = require('../services/import/importRunner');
const HttpError = require('../utils/HttpError');

async function uploadPolicies(req, res) {
  if (!req.file) throw new HttpError(400, 'Send a file in the "file" field');

  const { path: filePath, originalname } = req.file;
  const extension = path.extname(originalname).toLowerCase();

  // The temporary file is deleted before responding, even if the import fails
  const summary = await runImportInWorker(filePath, extension).finally(() =>
    fs.rm(filePath, { force: true }),
  );

  res.json(summary);
}

module.exports = { uploadPolicies };
