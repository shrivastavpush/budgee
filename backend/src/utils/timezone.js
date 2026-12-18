// Only accept real IANA zones (used to group daily totals by the user's day);
// anything else falls back to UTC so a bad query param can't break a request.
const safeTimeZone = (tz) => {
  if (typeof tz !== 'string' || tz.length > 64) return 'UTC'
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return tz
  } catch {
    return 'UTC'
  }
}

// "YYYY-MM" of `now` as seen in `timeZone` (budgets reset on the user's 1st).
const monthKey = (timeZone, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).format(now)

// "YYYY-MM-DD" of `now` as seen in `timeZone`.
const dayKey = (timeZone, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)

module.exports = { safeTimeZone, monthKey, dayKey }
