import { formatINRWhole } from '../../shared/utils/helper.js'

// Plain-language readouts built from numbers the dashboard already has.

export const daysInMonth = (now) =>
  new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

// What you can spend today without breaking this month's budgets: what is left
// across all budgets, spread over the days that remain (today included).
export const safeToSpend = (budgets, now = new Date()) => {
  if (!budgets?.length) return null
  const limit = budgets.reduce((t, b) => t + b.limit, 0)
  const spent = budgets.reduce((t, b) => t + b.spent, 0)
  const daysLeft = daysInMonth(now) - now.getDate() + 1
  const left = limit - spent
  return {
    perDay: Math.max(0, left / daysLeft),
    left,
    daysLeft,
    over: left < 0,
    count: budgets.length,
  }
}

// Returns up to `max` insights, most important first.
// { id, tone: 'bad' | 'warn' | 'good' | 'info', emoji, text }
export const buildInsights = (
  { budgets = [], weekDelta = null, topCategories = [] },
  now = new Date(),
  max = 3
) => {
  const out = []

  for (const b of budgets) {
    const ratio = b.limit ? b.spent / b.limit : 0
    if (ratio >= 1)
      out.push({
        id: `over-${b.category}`,
        tone: 'bad',
        rank: 0,
        emoji: '🚨',
        text: `${b.category} is over budget by ${formatINRWhole(b.spent - b.limit)}.`,
      })
    else if (ratio >= 0.8)
      out.push({
        id: `near-${b.category}`,
        tone: 'warn',
        rank: 1,
        emoji: '⚠️',
        text: `${b.category} is at ${Math.round(ratio * 100)}% of its budget.`,
      })
  }

  // Month pace against the total budget.
  const total = budgets.reduce((t, b) => t + b.limit, 0)
  const spent = budgets.reduce((t, b) => t + b.spent, 0)
  const day = now.getDate()
  if (total > 0 && day >= 5) {
    const projected = (spent / day) * daysInMonth(now)
    const diff = total - projected
    if (Math.abs(diff) >= total * 0.05)
      out.push({
        id: 'pace',
        tone: diff >= 0 ? 'good' : 'warn',
        rank: diff >= 0 ? 3 : 2,
        emoji: diff >= 0 ? '🎯' : '📈',
        text:
          diff >= 0
            ? `At this pace you'll finish ${formatINRWhole(diff)} under your budgets.`
            : `At this pace you'll overshoot your budgets by ${formatINRWhole(-diff)}.`,
      })
  }

  if (weekDelta !== null && Math.abs(weekDelta) >= 15)
    out.push({
      id: 'week',
      tone: weekDelta > 0 ? 'warn' : 'good',
      rank: weekDelta > 0 ? 2 : 4,
      emoji: weekDelta > 0 ? '📊' : '👏',
      text:
        weekDelta > 0
          ? `You spent ${weekDelta}% more than the 7 days before.`
          : `You spent ${Math.abs(weekDelta)}% less than the 7 days before.`,
    })

  const top = topCategories[0]
  if (top && top.pct >= 40)
    out.push({
      id: 'top',
      tone: 'info',
      rank: 5,
      emoji: '🧭',
      text: `${top.name} is ${Math.round(top.pct)}% of your spending.`,
    })

  return out.sort((a, b) => a.rank - b.rank).slice(0, max)
}
