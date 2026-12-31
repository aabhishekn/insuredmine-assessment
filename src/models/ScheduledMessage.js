const { Schema, model } = require('mongoose');

// A message waiting to be inserted into the messages collection
const scheduledMessageSchema = new Schema(
  {
    message: { type: String, required: true },
    runAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'done'], default: 'pending' },
  },
  { timestamps: true },
);

// Used to find the pending messages that are due
scheduledMessageSchema.index({ status: 1, runAt: 1 });

module.exports = model('ScheduledMessage', scheduledMessageSchema);
