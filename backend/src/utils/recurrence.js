// Date maths for recurring transactions. All dates are UTC midnight, the same
// way the app stores a transaction's calendar date.
const DAY = 24 * 60 * 60 * 1000
const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly']

const daysInMonth = (year, month) =>
  new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

// The occurrence after `date`. `anchorDay` is the day-of-month the rule was
// created on, so a rule set for the 31st returns to the 31st after short months
// (Feb 28 -> Mar 31) instead of drifting to the 28th forever.
const nextOccurrence = (date, frequency, anchorDay = date.getUTCDate()) => {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  if (frequency === 'daily') return new Date(date.getTime() + DAY)
  if (frequency === 'weekly') return new Date(date.getTime() + 7 * DAY)
  if (frequency === 'monthly') {
    const y = year + Math.floor((month + 1) / 12)
    const m = (month + 1) % 12
    return new Date(Date.UTC(y, m, Math.min(anchorDay, daysInMonth(y, m))))
  }
  if (frequency === 'yearly') {
    return new Date(
      Date.UTC(
        year + 1,
        month,
        Math.min(anchorDay, daysInMonth(year + 1, month))
      )
    )
  }
  throw new Error(`Unknown frequency: ${frequency}`)
}

// Strip the time: a Date at 00:00 UTC of the same UTC calendar day.
const toUtcDay = (date) =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  )

module.exports = { FREQUENCIES, DAY, nextOccurrence, toUtcDay }
