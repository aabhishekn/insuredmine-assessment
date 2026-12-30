const { expect } = require('chai');
const request = require('supertest');
const app = require('../src/app');
const Agent = require('../src/models/Agent');
const Account = require('../src/models/Account');
const Lob = require('../src/models/Lob');
const Carrier = require('../src/models/Carrier');
const User = require('../src/models/User');
const Policy = require('../src/models/Policy');
const { connectDatabase, clearDatabase, cleanUpDatabase } = require('./helpers/database');
const {
  CSV_FILE,
  XLSX_FILE,
  BLANK_ROW_CSV_FILE,
  BLANK_ROW_XLSX_FILE,
  uploadFile,
  uploadChangedRow,
} = require('./helpers/upload');

const SAMPLE_COUNTS = { agents: 2, accounts: 2, lobs: 3, carriers: 2, users: 3, policies: 4 };

async function countRecords() {
  return {
    agents: await Agent.countDocuments(),
    accounts: await Account.countDocuments(),
    lobs: await Lob.countDocuments(),
    carriers: await Carrier.countDocuments(),
    users: await User.countDocuments(),
    policies: await Policy.countDocuments(),
  };
}

describe('POST /api/upload', () => {
  before(connectDatabase);
  beforeEach(clearDatabase);
  after(cleanUpDatabase);

  for (const [type, file] of [['CSV', CSV_FILE], ['XLSX', XLSX_FILE]]) {
    it(`imports a ${type} file into six collections`, async () => {
      const response = await uploadFile(file).expect(200);

      expect(response.body).to.deep.equal({ totalRows: 4, imported: 4, failed: 0, errors: [] });
      expect(await countRecords()).to.deep.equal(SAMPLE_COUNTS);
    });
  }

  it('creates no duplicates when the same file is uploaded twice', async () => {
    await uploadFile(CSV_FILE).expect(200);
    await uploadFile(CSV_FILE).expect(200);

    expect(await countRecords()).to.deep.equal(SAMPLE_COUNTS);
  });

  it('keeps people who share an email as separate users', async () => {
    await uploadFile(CSV_FILE).expect(200);

    expect(await User.countDocuments({ email: 'shared@example.com' })).to.equal(2);
  });

  it('matches an existing user even when the name has a different case', async () => {
    await uploadFile(CSV_FILE).expect(200);
    await uploadChangedRow({ 'Maya Iyer,': 'MAYA IYER,', 'POL-001': 'POL-005' }).expect(200);

    const users = await User.find({ email: 'maya@example.com' });
    expect(users).to.have.lengthOf(1);
    expect(await Policy.countDocuments({ userId: users[0]._id })).to.equal(3);
  });

  // Each pair looks the same on screen but is stored with different characters
  const lookAlikeNames = [
    ['an accented letter', 'Jos\u00e9 Cruz', 'Jose\u0301 Cruz'],
    ['a non-breaking space', 'Maya Iyer', 'Maya\u00a0Iyer'],
  ];

  for (const [description, firstName, secondName] of lookAlikeNames) {
    it(`links policies to one user when the name has ${description}`, async () => {
      await uploadChangedRow({ 'Maya Iyer,': `${firstName},` }).expect(200);
      await uploadChangedRow({ 'Maya Iyer,': `${secondName},`, 'POL-001': 'POL-002' }).expect(200);

      const users = await User.find();
      expect(users).to.have.lengthOf(1);
      expect(await Policy.countDocuments({ userId: users[0]._id })).to.equal(2);
    });
  }

  it('updates changed values but does not erase saved ones with blanks', async () => {
    await uploadFile(CSV_FILE).expect(200);
    await uploadChangedRow({ '100.10': '999', 'Ravi Das': '' }).expect(200);

    const policy = await Policy.findOne({ policyNumber: 'POL-001' });
    expect(policy.premiumAmount).to.equal(999);
    expect(policy.csr).to.equal('Ravi Das');
  });

  it('skips an invalid row and explains why', async () => {
    const response = await uploadChangedRow({
      'maya@example.com': '',
      '2024-01-01': '2024-02-30',
    }).expect(200);

    expect(response.body).to.deep.equal({
      totalRows: 1,
      imported: 0,
      failed: 1,
      errors: [{ row: 2, reasons: ['email is required', 'startDate has an invalid value'] }],
    });
    expect(await Policy.countDocuments()).to.equal(0);
  });

  for (const [type, file] of [['CSV', BLANK_ROW_CSV_FILE], ['XLSX', BLANK_ROW_XLSX_FILE]]) {
    it(`reports the real row number after a blank row in a ${type} file`, async () => {
      const response = await uploadFile(file).expect(200);

      expect(response.body.totalRows).to.equal(2);
      expect(response.body.errors).to.deep.equal([{ row: 4, reasons: ['email is required'] }]);
    });
  }

  const rejectedFiles = [
    ['an unsupported file type', 'text', 'notes.pdf', 'Only .csv and .xlsx files are allowed'],
    ['an empty file', '', 'empty.csv', 'File has no data rows'],
    ['a file with missing columns', 'agent\nAsha', 'short.csv', 'Missing columns: policy_number'],
    ['a broken Excel file', 'not excel', 'broken.xlsx', 'File could not be read'],
  ];

  for (const [description, content, filename, message] of rejectedFiles) {
    it(`rejects ${description}`, async () => {
      const response = await uploadFile(Buffer.from(content), filename).expect(400);

      expect(response.body.error).to.include(message);
    });
  }

  it('rejects a request without a file', async () => {
    await request(app).post('/api/upload').expect(400);
  });

  it('rejects a file larger than 10 MB', async () => {
    await uploadFile(Buffer.alloc(11 * 1024 * 1024), 'large.csv').expect(413);
  });
});
