const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const app = require('../../src/app');

const CSV_FILE = path.join(__dirname, '../fixtures/policies.csv');
const XLSX_FILE = path.join(__dirname, '../fixtures/policies.xlsx');

const csvLines = fs.readFileSync(CSV_FILE, 'utf8').trim().split('\n');

function uploadFile(file, filename) {
  return request(app).post('/api/upload').attach('file', file, filename);
}

// Uploads the header and first row of the sample file after changing some text in the row
function uploadChangedRow(changes) {
  const [header, firstRow] = csvLines;
  const row = Object.entries(changes).reduce(
    (text, [oldValue, newValue]) => text.replace(oldValue, newValue),
    firstRow,
  );
  return uploadFile(Buffer.from(`${header}\n${row}`), 'changed.csv');
}

module.exports = { CSV_FILE, XLSX_FILE, uploadFile, uploadChangedRow };
