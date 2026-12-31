const { scheduleMessage } = require('../services/messages/scheduleService');

async function createMessage(req, res) {
  // req.body is undefined when no JSON is sent
  res.status(201).json(await scheduleMessage(req.body ?? {}));
}

module.exports = { createMessage };
