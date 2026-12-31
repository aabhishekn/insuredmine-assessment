const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { startScheduler } = require('./services/messages/messageScheduler');

const { PORT } = process.env;
const FINISH_REQUESTS_WITHIN_MS = 10_000;

// SIGTERM: sent by the monitor, SIGINT: Ctrl + C, disconnect: the monitor itself has ended
const STOP_EVENTS = ['SIGTERM', 'SIGINT', 'disconnect'];

// Stops taking new requests, lets the running ones finish, then closes the database
function stopServer(server) {
  if (!server.listening) return; // already stopping, npm sends the same signal more than once

  console.log('Server stopping');
  server.keepAliveTimeout = 1; // do not hold connections open after their last response
  setTimeout(() => server.closeAllConnections(), FINISH_REQUESTS_WITHIN_MS);

  server.close(async () => {
    await disconnectDatabase();
    console.log('Server stopped');
    process.exit();
  });
}

async function startServer() {
  await connectDatabase();
  console.log('MongoDB connected');
  startScheduler();

  const server = app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`Server running on port ${PORT}`);
  });

  for (const event of STOP_EVENTS) process.on(event, () => stopServer(server));
}

startServer();
