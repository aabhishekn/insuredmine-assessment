// Loaded into the server by the monitor test, to keep its CPU busy
const BUSY_MS = 50;

function keepBusy() {
  const end = Date.now() + BUSY_MS;
  while (Date.now() < end);
}

if (process.argv[1].endsWith('server.js')) setInterval(keepBusy, 1);
