// Accepts only real dates in YYYY-MM-DD format.
// JavaScript turns 2027-02-30 into 2 March, so the result is compared with the input.
function isRealDate(text) {
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

module.exports = { isRealDate };
