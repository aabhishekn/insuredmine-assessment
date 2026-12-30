// Strength 2 ignores case, so "Personal Auto" and "personal auto" are the same value
const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

const schemaOptions = {
  timestamps: true,
  collation: CASE_INSENSITIVE,
};

module.exports = schemaOptions;
