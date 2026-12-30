const { expect } = require('chai');
const request = require('supertest');
const app = require('../src/app');
const { connectDatabase, clearDatabase, cleanUpDatabase } = require('./helpers/database');
const { CSV_FILE, uploadFile } = require('./helpers/upload');

describe('Policy APIs', () => {
  before(async () => {
    await connectDatabase();
    await clearDatabase();
    await uploadFile(CSV_FILE).expect(200);
  });
  after(cleanUpDatabase);

  describe('GET /api/policies/search', () => {
    const search = (query) => request(app).get('/api/policies/search').query(query);

    it('returns the policies of a user, newest first', async () => {
      const { body } = await search({ username: 'Maya Iyer' }).expect(200);

      expect(body.map((policy) => policy.policyNumber)).to.deep.equal(['POL-002', 'POL-001']);
      expect(body[0]).to.deep.equal({
        policyNumber: 'POL-002',
        startDate: '2025-01-01',
        endDate: '2026-01-01',
        user: { firstname: 'Maya Iyer', email: 'maya@example.com' },
        category: 'Homeowners',
        company: 'Moonlight Mutual, Inc.',
        agent: 'Asha Rao',
        account: 'Maya Iyer Family',
        premiumAmount: 200.2,
        policyMode: 12,
        policyType: 'Single',
        producer: 'Pia Sen',
        csr: 'Ravi Das',
      });
    });

    it('ignores case and extra spaces in the name', async () => {
      const { body } = await search({ username: '  KIRAN patil ' }).expect(200);

      expect(body).to.have.lengthOf(1);
    });

    it('returns 404 for an unknown user', async () => {
      await search({ username: 'Nobody' }).expect(404);
    });

    const invalidQueries = [
      ['missing', {}],
      ['blank', { username: ' ' }],
      ['a database operator', { 'username[$ne]': 'x' }],
    ];

    for (const [description, query] of invalidQueries) {
      it(`returns 400 when username is ${description}`, async () => {
        await search(query).expect(400);
      });
    }
  });

  describe('GET /api/policies/aggregate', () => {
    it('groups policies by user with a count and total premium', async () => {
      const { body } = await request(app).get('/api/policies/aggregate').expect(200);

      const summary = body.map((result) => [
        result.user.firstname,
        result.policyCount,
        result.totalPremium,
      ]);
      expect(summary).to.deep.equal([
        ['Maya Iyer', 2, 300.3],
        ['Kiran Patil', 1, 50],
        ['Rohan Mehta', 1, 75.5],
      ]);
      expect(body[0].policies.map((policy) => policy.policyNumber)).to.deep.equal([
        'POL-002',
        'POL-001',
      ]);
    });
  });
});
