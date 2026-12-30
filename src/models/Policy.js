const { Schema, model } = require('mongoose');
const schemaOptions = require('./schemaOptions');

const { ObjectId } = Schema.Types;

// A missing startDate is reported by its own rule
function isAfterStartDate(endDate) {
  return !this.startDate || endDate > this.startDate;
}

const policySchema = new Schema(
  {
    policyNumber: { type: String, required: true, unique: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: isAfterStartDate,
        message: 'endDate must be after startDate',
      },
    },

    userId: { type: ObjectId, ref: 'User', required: true, index: true },
    categoryId: { type: ObjectId, ref: 'Lob', required: true },
    companyId: { type: ObjectId, ref: 'Carrier', required: true },
    agentId: { type: ObjectId, ref: 'Agent' },
    accountId: { type: ObjectId, ref: 'Account' },

    premiumAmount: { type: Number },
    policyMode: { type: Number },
    policyType: { type: String, trim: true },
    producer: { type: String, trim: true },
    csr: { type: String, trim: true },
  },
  schemaOptions,
);

module.exports = model('Policy', policySchema);
