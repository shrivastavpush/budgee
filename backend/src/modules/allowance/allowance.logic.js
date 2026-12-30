// Pure maths for the daily allowance. Days are 'YYYY-MM-DD' strings (the user's
// calendar), money is integer cents.
const DAY_MS = 864e5

// Whole days from a to b (b - a).
const daysBetween = (a, b) =>
  Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS)

/**
 * What can be spent today, rolling unspent (or overspent) money into the days left:
 *   today's allowance = (budget - spent before today) / days left including today.
 *
 * `spentByDay` maps 'YYYY-MM-DD' -> cents spent that day (any days; only those inside
 * the period count).
 */
const computeAllowance = ({
  amountCents,
  startDate,
  endDate,
  today,
  spentByDay,
}) => {
  const totalDays = daysBetween(startDate, endDate) + 1
  const state =
    today < startDate ? 'upcoming' : today > endDate ? 'ended' : 'active'

  let spentCents = 0
  let spentBeforeCents = 0
  let spentTodayCents = 0
  for (const [day, cents] of Object.entries(spentByDay)) {
    if (day < startDate || day > endDate) continue
    spentCents += cents
    if (day < today) spentBeforeCents += cents
    else if (day === today) spentTodayCents += cents
  }

  const daysLeft =
    state === 'ended'
      ? 0
      : state === 'upcoming'
        ? totalDays
        : daysBetween(today, endDate) + 1
  const leftCents = amountCents - spentCents
  // Floor to whole paise; negative when overspent (the app shows it as over).
  const todayLimitCents =
    daysLeft > 0 ? Math.floor((amountCents - spentBeforeCents) / daysLeft) : 0

  return {
    state,
    totalDays,
    daysLeft,
    spentCents,
    leftCents,
    spentTodayCents,
    todayLimitCents,
    todayLeftCents: todayLimitCents - spentTodayCents,
  }
}

module.exports = { computeAllowance, daysBetween }
