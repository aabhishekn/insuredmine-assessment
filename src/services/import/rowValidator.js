const Lob = require('../../models/Lob');
const Carrier = require('../../models/Carrier');
const User = require('../../models/User');
const Policy = require('../../models/Policy');

// These ids are known only after the related records are saved
const UNSAVED_LINKS = ['userId', 'categoryId', 'companyId'];

function describeError(error) {
  if (error.name === 'CastError') return `${error.path} has an invalid value`;
  if (error.kind === 'required') return `${error.path} is required`;
  return error.message;
}

async function findDocumentErrors(document, options) {
  try {
    await document.validate(options);
    return [];
  } catch (error) {
    if (error.name !== 'ValidationError') throw error;
    return Object.values(error.errors).map(describeError);
  }
}

// Bulk writes skip Mongoose validation, so each row is checked here with the same schema rules
async function findRowErrors({ lob, carrier, user, policy }) {
  const errors = await Promise.all([
    findDocumentErrors(new Lob(lob)),
    findDocumentErrors(new Carrier(carrier)),
    findDocumentErrors(new User(user)),
    findDocumentErrors(new Policy(policy), { pathsToSkip: UNSAVED_LINKS }),
  ]);

  return errors.flat();
}

module.exports = { findRowErrors };
