const { Schema, model } = require('mongoose');
const schemaOptions = require('./schemaOptions');

// LOB = line of business, the policy category
const lobSchema = new Schema(
  {
    categoryName: { type: String, required: true, unique: true, trim: true },
  },
  schemaOptions,
);

module.exports = model('Lob', lobSchema);
