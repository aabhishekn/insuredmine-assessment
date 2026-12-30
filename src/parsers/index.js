const parseCsv = require('./csvParser');
const parseXlsx = require('./xlsxParser');

const parsers = {
  '.csv': parseCsv,
  '.xlsx': parseXlsx,
};

// Returns [{ rowNumber, cells }], without blank rows
function parseFile(filePath, extension) {
  return parsers[extension](filePath);
}

const SUPPORTED_EXTENSIONS = Object.keys(parsers);

module.exports = { parseFile, SUPPORTED_EXTENSIONS };
