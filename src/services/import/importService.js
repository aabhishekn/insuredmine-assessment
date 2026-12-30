const Agent = require('../../models/Agent');
const Account = require('../../models/Account');
const Lob = require('../../models/Lob');
const Carrier = require('../../models/Carrier');
const User = require('../../models/User');
const Policy = require('../../models/Policy');
const { mapRow } = require('./rowMapper');
const { findRowErrors } = require('./rowValidator');
const { buildKey, saveRecords, findIds } = require('./recordSaver');

const FIRST_DATA_ROW = 2; // row 1 of the sheet is the header

// Records a policy points to, and the policy field that stores each id
const LINKED_RECORDS = [
  { name: 'agent', Model: Agent, keyFields: ['name'], idField: 'agentId' },
  { name: 'account', Model: Account, keyFields: ['name'], idField: 'accountId' },
  { name: 'lob', Model: Lob, keyFields: ['categoryName'], idField: 'categoryId' },
  { name: 'carrier', Model: Carrier, keyFields: ['companyName'], idField: 'companyId' },
  { name: 'user', Model: User, keyFields: ['firstname', 'email', 'dob'], idField: 'userId' },
];

async function splitByValidity(rows) {
  const validRows = [];
  const errors = [];

  for (const [index, row] of rows.entries()) {
    const mappedRow = mapRow(row);
    const reasons = await findRowErrors(mappedRow);

    if (reasons.length === 0) validRows.push(mappedRow);
    else errors.push({ row: index + FIRST_DATA_ROW, reasons });
  }

  return { validRows, errors };
}

const hasKey = (record, keyFields) => keyFields.every((field) => record[field]);

// Saves one kind of linked record and returns a function that finds the id for a row
async function saveLinkedRecords(validRows, { name, Model, keyFields, idField }) {
  const records = validRows
    .map((row) => row[name])
    .filter((record) => hasKey(record, keyFields));

  await saveRecords(Model, records, keyFields);
  const ids = await findIds(Model, records, keyFields);

  return (row) =>
    hasKey(row[name], keyFields) ? { [idField]: ids.get(buildKey(row[name], keyFields)) } : {};
}

async function importRows(rows) {
  const { validRows, errors } = await splitByValidity(rows);

  const idFinders = await Promise.all(
    LINKED_RECORDS.map((linkedRecord) => saveLinkedRecords(validRows, linkedRecord)),
  );

  const policies = validRows.map((row) =>
    Object.assign({}, row.policy, ...idFinders.map((findId) => findId(row))),
  );
  await saveRecords(Policy, policies, ['policyNumber']);

  return {
    totalRows: rows.length,
    imported: validRows.length,
    failed: errors.length,
    errors,
  };
}

module.exports = { importRows };
