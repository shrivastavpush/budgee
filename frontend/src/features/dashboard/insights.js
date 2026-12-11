// Budget readouts built from numbers the dashboard already has.

const daysInMonth = (now) =>
  new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

// Average room per day, based only on what remains in the configured budgets.
export const dailyBudgetRoom = (budgets, now = new Date()) => {
  if (!budgets?.length) return null
  const limit = budgets.reduce((t, b) => t + b.limit, 0)
  const spent = budgets.reduce((t, b) => t + b.spent, 0)
  const daysLeft = daysInMonth(now) - now.getDate() + 1
  const left = limit - spent
  return {
    perDay: Math.max(0, left / daysLeft),
    left,
    used: limit > 0 ? Math.min(1, spent / limit) : 1,
    daysLeft,
    over: left < 0,
    count: budgets.length,
  }
}
