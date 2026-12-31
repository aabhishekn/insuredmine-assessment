const { expect } = require('chai');
const request = require('supertest');
const app = require('../src/app');
const Message = require('../src/models/Message');
const ScheduledMessage = require('../src/models/ScheduledMessage');
const { insertDueMessages } = require('../src/services/messages/messageScheduler');
const { connectDatabase, clearDatabase, cleanUpDatabase } = require('./helpers/database');

const VALID_BODY = { message: 'Policy renewal due', day: '2099-01-05', time: '10:30' };
const PAST = new Date('2020-01-01T10:00:00Z');
const FUTURE = new Date('2099-01-01T10:00:00Z');

describe('Scheduled messages', () => {
  before(connectDatabase);
  beforeEach(clearDatabase);
  after(cleanUpDatabase);

  describe('POST /api/messages', () => {
    const send = (changes) =>
      request(app)
        .post('/api/messages')
        .send({ ...VALID_BODY, ...changes });

    it('saves the message as pending, with Indian time converted to UTC', async () => {
      const { body } = await send().expect(201);
      expect(body).to.include({ ...VALID_BODY, status: 'pending' });

      const saved = await ScheduledMessage.findById(body.id);
      expect(saved.runAt.toISOString()).to.equal('2099-01-05T05:00:00.000Z');
      expect(await Message.countDocuments()).to.equal(0);
    });

    const invalidBodies = [
      ['a blank message', { message: ' ' }, 'message is required'],
      ['a date that does not exist', { day: '2099-02-30' }, 'day must be'],
      ['a weekday name', { day: 'Monday' }, 'day must be'],
      ['a missing day', { day: undefined }, 'day must be'],
      ['a 12-hour time', { time: '10:30 PM' }, 'time must be'],
      ['an hour that does not exist', { time: '24:00' }, 'time must be'],
      ['a time in the past', { day: '2020-01-01' }, 'must be in the future'],
    ];

    for (const [description, changes, message] of invalidBodies) {
      it(`rejects ${description}`, async () => {
        const { body } = await send(changes).expect(400);

        expect(body.error).to.include(message);
        expect(await ScheduledMessage.countDocuments()).to.equal(0);
      });
    }
  });

  describe('insertDueMessages', () => {
    it('inserts a due message and marks it as done', async () => {
      const { id } = await ScheduledMessage.create({ message: 'Hello', runAt: PAST });
      await insertDueMessages();

      const [message] = await Message.find();
      expect(message.message).to.equal('Hello');
      expect(message.scheduledFor).to.deep.equal(PAST);
      expect((await ScheduledMessage.findById(id)).status).to.equal('done');
    });

    it('leaves a message alone until its time comes', async () => {
      const { id } = await ScheduledMessage.create({ message: 'Later', runAt: FUTURE });
      await insertDueMessages();

      expect(await Message.countDocuments()).to.equal(0);
      expect((await ScheduledMessage.findById(id)).status).to.equal('pending');
    });

    it('does not insert twice if the server stopped before marking it as done', async () => {
      const { id } = await ScheduledMessage.create({ message: 'Once', runAt: PAST });
      await insertDueMessages();
      await ScheduledMessage.updateOne({ _id: id }, { status: 'pending' });
      await insertDueMessages();

      expect(await Message.countDocuments()).to.equal(1);
      expect((await ScheduledMessage.findById(id)).status).to.equal('done');
    });
  });
});
