const { Schema, model } = require('mongoose');
const schemaOptions = require('./schemaOptions');

const userSchema = new Schema(
  {
    // Holds the full name, as given in the sheet
    firstname: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    zip: { type: String, trim: true },
    gender: { type: String, trim: true },
    userType: { type: String, trim: true },
  },
  schemaOptions,
);

// Emails are shared by different people, so all three fields together identify a user
userSchema.index({ firstname: 1, email: 1, dob: 1 }, { unique: true });

module.exports = model('User', userSchema);
