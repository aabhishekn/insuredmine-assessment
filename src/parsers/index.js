const parseCsv = require('./csvParser');
const parseXlsx = require('./xlsxParser');

const parsers = {
  '.csv': parseCsv,
  '.xlsx': parseXlsx,
};

function parseFile(filePath, extension) {
  return parsers[extension](filePath);
}

module.exports = { parseFile };
