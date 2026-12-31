const Message = require('../../models/Message');
const ScheduledMessage = require('../../models/ScheduledMessage');

const CHECK_EVERY_MS = 1000;

// Reuses the scheduled message's id, so a repeat after a crash cannot insert it twice
function toInsert({ _id, message, runAt }) {
  return {
    updateOne: {
      filter: { _id },
      update: { $setOnInsert: { message, scheduledFor: runAt } },
      upsert: true,
    },
  };
}

async function insertDueMessages() {
  const dueMessages = await ScheduledMessage.find({
    status: 'pending',
    runAt: { $lte: new Date() },
  }).lean();
  if (dueMessages.length === 0) return;

  await Message.bulkWrite(dueMessages.map(toInsert));

  const ids = dueMessages.map(({ _id }) => _id);
  await ScheduledMessage.updateMany({ _id: { $in: ids } }, { status: 'done' });
}

// The next check is planned only after the current one ends, so checks never overlap
async function startScheduler() {
  try {
    await insertDueMessages();
  } catch (error) {
    console.error('Could not insert due messages, trying again:', error.message);
  }
  setTimeout(startScheduler, CHECK_EVERY_MS);
}

module.exports = { insertDueMessages, startScheduler };
