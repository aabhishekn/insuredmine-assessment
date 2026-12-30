const { Schema, model } = require('mongoose');
const schemaOptions = require('./schemaOptions');

const agentSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
  },
  schemaOptions,
);

module.exports = model('Agent', agentSchema);
