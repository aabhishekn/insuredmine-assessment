const { MulterError } = require('multer');

function getStatus(error) {
  if (error instanceof MulterError) return error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
  return error.status ?? 500;
}

// Express recognises an error handler by its four parameters
function errorHandler(error, req, res, next) {
  const status = getStatus(error);

  if (status === 500) {
    console.error(error);
    return res.status(status).json({ error: 'Internal server error' });
  }

  res.status(status).json({ error: error.message });
}

module.exports = errorHandler;
