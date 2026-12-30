const { collation } = require('../../models/schemaOptions');

// Same text in a different case gives the same key, matching the database rule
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

// Updates the record if its key exists, otherwise inserts it
function toUpsert(record, keyFields) {
  const filter = {};
  const changes = { ...record };

  for (const field of keyFields) {
    filter[field] = record[field];
    delete changes[field];
  }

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

// Returns a Map of record key -> _id
async function findIds(Model, records, keyFields) {
  const [firstField] = keyFields;
  const values = [...new Set(records.map((record) => record[firstField]))];
  const documents = await Model.find({ [firstField]: { $in: values } })
    .select(keyFields)
    .lean();

  return new Map(documents.map((document) => [buildKey(document, keyFields), document._id]));
}

module.exports = { buildKey, saveRecords, findIds };
