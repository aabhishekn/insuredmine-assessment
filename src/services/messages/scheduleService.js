const ScheduledMessage = require('../../models/ScheduledMessage');
const HttpError = require('../../utils/HttpError');
const { isRealDate } = require('../../utils/date');

const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/; // 00:00 to 23:59
const INDIA_OFFSET = '+05:30';

// Turns a day and time in India into an exact moment
function parseRunAt(day, time) {
  if (!isRealDate(day)) throw new HttpError(400, 'day must be a real date like 2027-01-31');
  if (!TIME_FORMAT.test(time)) throw new HttpError(400, 'time must be in 24-hour format like 18:30');

  const runAt = new Date(`${day}T${time}:00${INDIA_OFFSET}`);
  if (runAt <= new Date()) throw new HttpError(400, 'day and time must be in the future');
  return runAt;
}

async function scheduleMessage({ message, day, time }) {
  const isValid = typeof message === 'string' && message.trim() !== '';
  if (!isValid) throw new HttpError(400, 'message is required');

  const runAt = parseRunAt(day, time);
  const { id, status } = await ScheduledMessage.create({ message, runAt });
  return { id, message, day, time, status };
}

module.exports = { scheduleMessage };
