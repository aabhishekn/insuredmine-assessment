const fs = require('node:fs/promises');
const { parse } = require('csv-parse/sync');

async function parseCsv(filePath) {
  const content = await fs.readFile(filePath);

  return parse(content, {
    columns: true, // use the header row as object keys
    bom: true, // drop the hidden mark Excel adds at the start of a file
    trim: true,
    skip_empty_lines: true,
    skip_records_with_empty_values: true,
  });
}

module.exports = parseCsv;
