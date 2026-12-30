const policyService = require('../services/policyService');
const HttpError = require('../utils/HttpError');

async function searchPolicies(req, res) {
  const { username } = req.query;
  const isValid = typeof username === 'string' && username.trim() !== '';
  if (!isValid) throw new HttpError(400, 'username is required');

  res.json(await policyService.findPoliciesByUsername(username.trim()));
}

async function aggregatePolicies(req, res) {
  res.json(await policyService.getPoliciesByUser());
}

module.exports = { searchPolicies, aggregatePolicies };
