const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');

const { PORT } = process.env;

// Stops taking new requests, lets the running ones finish, then closes the database
function stopServer(server) {
  console.log('Server stopping');
  server.keepAliveTimeout = 1; // do not hold connections open after their last response

  server.close(async () => {
    await disconnectDatabase();
    console.log('Server stopped');
  });
}

async function startServer() {
  await connectDatabase();
  console.log('MongoDB connected');

  const server = app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`Server running on port ${PORT}`);
  });

  process.once('SIGTERM', () => stopServer(server)); // sent by the CPU monitor
  process.once('SIGINT', () => stopServer(server)); // sent by Ctrl + C
}

startServer();
