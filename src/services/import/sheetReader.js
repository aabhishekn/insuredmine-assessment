const { parseFile } = require('../../parsers');
const HttpError = require('../../utils/HttpError');
const { REQUIRED_COLUMNS } = require('./columnMap');

async function parseOrReject(filePath, extension) {
  try {
    return await parseFile(filePath, extension);
  } catch (error) {
    throw new HttpError(400, `File could not be read: ${error.message}`);
  }
}

// Rejects the whole file early when it can never be imported
async function readSheetRows(filePath, extension) {
  const rows = await parseOrReject(filePath, extension);
  if (rows.length === 0) throw new HttpError(400, 'File has no data rows');

  const missingColumns = REQUIRED_COLUMNS.filter((column) => !(column in rows[0].cells));
  if (missingColumns.length > 0) {
    throw new HttpError(400, `Missing columns: ${missingColumns.join(', ')}`);
  }

  return rows;
}

module.exports = { readSheetRows };
