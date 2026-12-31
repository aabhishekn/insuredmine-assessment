const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { expect } = require('chai');
const CpuTracker = require('../src/services/monitor/CpuTracker');

const MONITOR_FILE = path.join(__dirname, '../src/monitor.js');
const HIGH_CPU_FILE = path.join(__dirname, 'helpers/highCpu.js');
const GIVE_UP_AFTER_MS = 8000; // stops the monitor, so a failing test cannot hang

describe('CPU monitor', () => {
  describe('CpuTracker', () => {
    const checkAll = (readings) => {
      const tracker = new CpuTracker();
      return readings.map((cpu) => tracker.isOverloaded(cpu));
    };

    it('asks for a restart at the third high reading in a row', () => {
      expect(checkAll([70, 95, 120])).to.deep.equal([false, false, true]);
    });

    it('ignores readings below 70%', () => {
      expect(checkAll([69.9, 69.9, 69.9])).to.deep.equal([false, false, false]);
    });

    it('starts counting again after a normal reading', () => {
      expect(checkAll([90, 90, 10, 90, 90])).to.not.include(true);
    });

    it('starts counting again after a restart', () => {
      expect(checkAll([90, 90, 90, 90, 90])).to.deep.equal([false, false, true, false, false]);
    });
  });

  it('restarts a server that keeps the CPU busy', async () => {
    const monitor = spawn(process.execPath, ['--require', HIGH_CPU_FILE, MONITOR_FILE], {
      env: { ...process.env, PORT: 0 }, // 0 picks any free port
      timeout: GIVE_UP_AFTER_MS,
    });
    const ended = once(monitor, 'exit');

    try {
      let output = '';
      for await (const text of monitor.stdout) {
        output += text;
        if (output.split('Server running').length > 2) break; // started twice
      }

      expect(output).to.match(/CPU is too high.*Server stopped.*Server running/s);
    } finally {
      monitor.kill();
      await ended;
    }
  });
});
