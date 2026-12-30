// For each collection: our field name -> column name in the sheet
const COLUMN_MAP = {
  agent: {
    name: 'agent',
  },
  account: {
    name: 'account_name',
    accountType: 'account_type',
  },
  lob: {
    categoryName: 'category_name',
  },
  carrier: {
    companyName: 'company_name',
  },
  user: {
    firstname: 'firstname',
    email: 'email',
    dob: 'dob',
    phone: 'phone',
    address: 'address',
    city: 'city',
    state: 'state',
    zip: 'zip',
    gender: 'gender',
    userType: 'userType',
  },
  policy: {
    policyNumber: 'policy_number',
    startDate: 'policy_start_date',
    endDate: 'policy_end_date',
    premiumAmount: 'premium_amount',
    policyMode: 'policy_mode',
    policyType: 'policy_type',
    producer: 'producer',
    csr: 'csr',
  },
};

const DATE_COLUMNS = ['dob', 'policy_start_date', 'policy_end_date'];

const REQUIRED_COLUMNS = [
  'policy_number',
  'policy_start_date',
  'policy_end_date',
  'category_name',
  'company_name',
  'firstname',
  'email',
  'dob',
];

module.exports = { COLUMN_MAP, DATE_COLUMNS, REQUIRED_COLUMNS };
