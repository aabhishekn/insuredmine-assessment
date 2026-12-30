const { Schema, model } = require('mongoose');
const schemaOptions = require('./schemaOptions');

const carrierSchema = new Schema(
  {
    companyName: { type: String, required: true, unique: true, trim: true },
  },
  schemaOptions,
);

module.exports = model('Carrier', carrierSchema);
