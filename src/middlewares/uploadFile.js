const path = require('node:path');
const multer = require('multer');
const { SUPPORTED_EXTENSIONS } = require('../parsers');
const HttpError = require('../utils/HttpError');

const UPLOAD_FOLDER = 'uploads';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

function allowSupportedFiles(req, file, done) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (SUPPORTED_EXTENSIONS.includes(extension)) done(null, true);
  else done(new HttpError(400, `Only ${SUPPORTED_EXTENSIONS.join(' and ')} files are allowed`));
}

const upload = multer({
  dest: UPLOAD_FOLDER,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: allowSupportedFiles,
});

module.exports = upload.single('file');
