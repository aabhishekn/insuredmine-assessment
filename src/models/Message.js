const { Schema, model } = require('mongoose');

const messageSchema = new Schema(
  {
    message: { type: String, required: true },
    scheduledFor: { type: Date, required: true },
  },
  { timestamps: { createdAt: 'insertedAt', updatedAt: false } },
);

module.exports = model('Message', messageSchema);
