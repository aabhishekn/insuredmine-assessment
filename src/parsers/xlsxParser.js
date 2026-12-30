const { readSheet } = require('read-excel-file/node');

// Returns text for every cell, so rows look the same as the ones from a CSV
function toText(value) {
  if (value === null) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

async function parseXlsx(filePath) {
  const [headers = [], ...rows] = await readSheet(filePath);

  return rows
    .filter((row) => row.some((value) => value !== null))
    .map((row) =>
      Object.fromEntries(headers.map((header, index) => [header, toText(row[index])])),
    );
}

module.exports = parseXlsx;
