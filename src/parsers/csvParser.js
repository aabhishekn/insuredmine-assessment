const fs = require('node:fs/promises');
const { parse } = require('csv-parse/sync');

const HEADER_ROWS = 1;

const hasValue = (cells) => Object.values(cells).some((value) => value !== '');

async function parseCsv(filePath) {
  const content = await fs.readFile(filePath);

  const records = parse(content, {
    columns: true, // use the header row as object keys
    bom: true, // drop the hidden mark Excel adds at the start of a file
    trim: true,
    skip_empty_lines: true,
    info: true, // also return the position of each record
  });

  return records
    .map(({ record, info }) => ({
      rowNumber: HEADER_ROWS + info.empty_lines + info.records,
      cells: record,
    }))
    .filter(({ cells }) => hasValue(cells));
}

module.exports = parseCsv;
