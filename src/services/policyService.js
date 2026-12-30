const Agent = require('../models/Agent');
const Account = require('../models/Account');
const Lob = require('../models/Lob');
const Carrier = require('../models/Carrier');
const User = require('../models/User');
const Policy = require('../models/Policy');
const HttpError = require('../utils/HttpError');

const LINKED_FIELDS = [
  { path: 'userId', model: User, select: 'firstname email' },
  { path: 'categoryId', model: Lob, select: 'categoryName' },
  { path: 'companyId', model: Carrier, select: 'companyName' },
  { path: 'agentId', model: Agent, select: 'name' },
  { path: 'accountId', model: Account, select: 'name' },
];

const toDateText = (date) => date.toISOString().slice(0, 10);

// Replaces ids with readable names
function toPolicyInfo(policy) {
  return {
    policyNumber: policy.policyNumber,
    startDate: toDateText(policy.startDate),
    endDate: toDateText(policy.endDate),
    user: { firstname: policy.userId.firstname, email: policy.userId.email },
    category: policy.categoryId.categoryName,
    company: policy.companyId.companyName,
    agent: policy.agentId?.name,
    account: policy.accountId?.name,
    premiumAmount: policy.premiumAmount,
    policyMode: policy.policyMode,
    policyType: policy.policyType,
    producer: policy.producer,
    csr: policy.csr,
  };
}

async function findPoliciesByUsername(username) {
  // Two people can share a name, so more than one user may match
  const users = await User.find({ firstname: username }).select('_id').lean();
  if (users.length === 0) throw new HttpError(404, `No user found with name "${username}"`);

  const policies = await Policy.find({ userId: { $in: users.map((user) => user._id) } })
    .sort({ startDate: -1 })
    .populate(LINKED_FIELDS)
    .lean();

  return policies.map(toPolicyInfo);
}

const dateToText = (field) => ({ $dateToString: { date: field, format: '%Y-%m-%d' } });

// One result per user, with all their policies inside
function getPoliciesByUser() {
  return Policy.aggregate([
    { $sort: { startDate: -1 } },
    {
      $group: {
        _id: '$userId',
        policyCount: { $sum: 1 },
        totalPremium: { $sum: '$premiumAmount' },
        policies: {
          $push: {
            policyNumber: '$policyNumber',
            startDate: dateToText('$startDate'),
            endDate: dateToText('$endDate'),
            premiumAmount: '$premiumAmount',
          },
        },
      },
    },
    {
      $lookup: {
        from: User.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    {
      $replaceWith: {
        user: { firstname: '$user.firstname', email: '$user.email' },
        policyCount: '$policyCount',
        totalPremium: { $round: ['$totalPremium', 2] },
        policies: '$policies',
      },
    },
    { $sort: { policyCount: -1, 'user.firstname': 1 } },
  ]);
}

module.exports = { findPoliciesByUsername, getPoliciesByUser };
