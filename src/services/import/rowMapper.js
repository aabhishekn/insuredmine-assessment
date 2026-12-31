const { isRealDate } = require('../../utils/date');
const { COLUMN_MAP, DATE_COLUMNS } = require('./columnMap');

const INVALID_DATE = new Date(NaN);

const parseDate = (text) => (isRealDate(text) ? new Date(text) : INVALID_DATE);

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
