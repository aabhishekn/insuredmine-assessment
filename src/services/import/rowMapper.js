const { COLUMN_MAP, DATE_COLUMNS } = require('./columnMap');

const INVALID_DATE = new Date(NaN);

// Accepts only real dates in YYYY-MM-DD format.
// JavaScript turns 2027-02-30 into 2 March, so the result is compared with the input.
function parseDate(text) {
  const date = new Date(`${text}T00:00:00Z`);
  const isValid = !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
  return isValid ? date : INVALID_DATE;
}

// Blank values are left out, so they never overwrite saved data
function pickFields(row, fields) {
  const record = {};

  for (const [field, column] of Object.entries(fields)) {
    const value = row[column];
    if (value) {
      record[field] = DATE_COLUMNS.includes(column) ? parseDate(value) : value;
    }
  }

  return record;
}

// Splits one sheet row into { agent, account, lob, carrier, user, policy }
function mapRow(row) {
  const entries = Object.entries(COLUMN_MAP).map(([name, fields]) => [
    name,
    pickFields(row, fields),
  ]);
  return Object.fromEntries(entries);
}

module.exports = { mapRow };
