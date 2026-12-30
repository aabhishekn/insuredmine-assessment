const app = require('./app');
const { connectDatabase } = require('./config/database');

const { PORT } = process.env;

async function startServer() {
  await connectDatabase();
  console.log('MongoDB connected');

  app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
