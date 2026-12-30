const { Schema, model } = require('mongoose');
const schemaOptions = require('./schemaOptions');

const accountSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    accountType: { type: String, trim: true },
  },
  schemaOptions,
);

module.exports = model('Account', accountSchema);
