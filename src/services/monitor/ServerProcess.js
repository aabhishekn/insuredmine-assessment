const path = require('node:path');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const pidusage = require('pidusage');

const SERVER_FILE = path.join(__dirname, '../../server.js');
const FORCE_STOP_AFTER_MS = 12_000; // a little longer than the server's own limit

// Runs the server as a separate process
class ServerProcess {
  #process;
  #onCrash;

  // onCrash is called when the server ends without being asked to
  constructor(onCrash) {
    this.#onCrash = onCrash;
  }

  start() {
    this.#process = fork(SERVER_FILE);
    this.#process.once('exit', this.#onCrash);
  }

  async readCpu() {
    const { cpu } = await pidusage(this.#process.pid);
    return cpu;
  }

  // Asks the server to stop, and forces it if it is stuck
  async stop() {
    const serverProcess = this.#process;
    serverProcess.off('exit', this.#onCrash);

    const forceStop = setTimeout(() => serverProcess.kill('SIGKILL'), FORCE_STOP_AFTER_MS);
    serverProcess.kill('SIGTERM');
    await once(serverProcess, 'exit');
    clearTimeout(forceStop);
  }
}

module.exports = ServerProcess;
