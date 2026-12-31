const { setTimeout: sleep } = require('node:timers/promises');
const CpuTracker = require('./services/monitor/CpuTracker');
const ServerProcess = require('./services/monitor/ServerProcess');

const CHECK_EVERY_MS = 1000;

const cpuTracker = new CpuTracker();
const server = new ServerProcess(() => {
  console.error('Server ended unexpectedly');
  process.exit(1);
});
let isStopping = false;

async function restartServer() {
  await server.stop();
  if (!isStopping) server.start();
}

async function watchCpu() {
  while (!isStopping) {
    await sleep(CHECK_EVERY_MS);
    const cpu = await server.readCpu();
    console.log(`CPU: ${cpu.toFixed(1)}%`);

    if (cpuTracker.isOverloaded(cpu)) {
      console.log('CPU is too high, restarting the server');
      await restartServer();
    }
  }
}

async function stopMonitor() {
  if (isStopping) return; // npm sends the same signal more than once
  isStopping = true;

  await server.stop();
  process.exit();
}

process.on('SIGINT', stopMonitor);
process.on('SIGTERM', stopMonitor);

server.start();
watchCpu().catch((error) => {
  // While stopping, the server may end in the middle of a reading
  if (!isStopping) throw error;
});
