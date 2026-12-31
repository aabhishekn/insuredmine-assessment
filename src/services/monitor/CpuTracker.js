const CPU_LIMIT = 70; // percent of one CPU core
const HIGH_READINGS_NEEDED = 3; // one short spike should not cause a restart

// Decides when the CPU has been high for long enough to restart the server
class CpuTracker {
  #highReadings = 0;

  isOverloaded(cpu) {
    this.#highReadings = cpu >= CPU_LIMIT ? this.#highReadings + 1 : 0;
    if (this.#highReadings < HIGH_READINGS_NEEDED) return false;

    this.#highReadings = 0;
    return true;
  }
}

module.exports = CpuTracker;
