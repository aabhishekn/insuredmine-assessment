const { collation } = require('../../models/schemaOptions');

// Same text in a different case gives the same key
function buildKey(record, keyFields) {
  const values = keyFields.map((field) => {
    const value = record[field];
    return value instanceof Date ? value.toISOString() : value.toLowerCase();
  });
  return JSON.stringify(values);
}

function mergeDuplicates(records, keyFields) {
  const uniqueRecords = new Map();

  for (const record of records) {
    const key = buildKey(record, keyFields);
    uniqueRecords.set(key, { ...uniqueRecords.get(key), ...record });
  }

  return [...uniqueRecords.values()];
}

function buildFilter(record, keyFields) {
  return Object.fromEntries(keyFields.map((field) => [field, record[field]]));
}

// Updates the record if its key exists, otherwise inserts it
function toUpsert(record, keyFields) {
  const filter = buildFilter(record, keyFields);
  const changes = { ...record };
  for (const field of keyFields) delete changes[field];

  return { updateOne: { filter, update: { $set: changes }, upsert: true, collation } };
}

async function saveRecords(Model, records, keyFields) {
  if (records.length === 0) return;

  await Model.init(); // unique indexes must exist before writing
  const operations = mergeDuplicates(records, keyFields).map((record) =>
    toUpsert(record, keyFields),
  );
  await Model.bulkWrite(operations, { ordered: false });
}

// Returns a Map of record key -> _id.
// MongoDB does the matching, because it treats more characters as equal than JavaScript does.
async function findIds(Model, records, keyFields) {
  const entries = await Promise.all(
    mergeDuplicates(records, keyFields).map(async (record) => {
      const { _id } = await Model.findOne(buildFilter(record, keyFields)).select('_id').lean();
      return [buildKey(record, keyFields), _id];
    }),
  );

  return new Map(entries);
}

module.exports = { buildKey, saveRecords, findIds };
