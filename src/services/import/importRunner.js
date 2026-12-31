const path = require('node:path');
const { Worker } = require('node:worker_threads');

const WORKER_FILE = path.join(__dirname, '../../workers/importWorker.js');

// Runs the import in a worker thread, so the server keeps answering other requests
function runImportInWorker(filePath, extension) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_FILE, { workerData: { filePath, extension } });

    worker.on('message', ({ result }) => {
      // Node sends its own messages here when it runs with --watch
      if (result) resolve(result);
    });
    worker.once('error', reject);
    // Has no effect if a result or an error already arrived
    worker.once('exit', (code) => reject(new Error(`Import worker stopped with code ${code}`)));
  });
}

module.exports = { runImportInWorker };
