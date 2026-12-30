const { readSheet } = require('read-excel-file/node');

const FIRST_DATA_ROW = 2; // row 1 of the sheet is the header

// Returns text for every cell, so rows look the same as the ones from a CSV
function toText(value) {
  if (value === null) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

async function parseXlsx(filePath) {
  const [headers = [], ...rows] = await readSheet(filePath);

  return rows
    .map((row, index) => ({ rowNumber: index + FIRST_DATA_ROW, values: row }))
    .filter(({ values }) => values.some((value) => value !== null))
    .map(({ rowNumber, values }) => ({
      rowNumber,
      cells: Object.fromEntries(headers.map((header, index) => [header, toText(values[index])])),
    }));
}

module.exports = parseXlsx;
