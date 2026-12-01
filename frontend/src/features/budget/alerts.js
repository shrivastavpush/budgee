// Decides which budgets just crossed 80% or 100%, remembering what was already
// announced this month so nobody is nagged twice for the same level.

export const levelOf = (spent, limit) => {
  if (!limit || limit <= 0) return 0
  const ratio = spent / limit
  return ratio >= 1 ? 100 : ratio >= 0.8 ? 80 : 0
}

// stored: { "<category>:<YYYY-MM>": 0 | 80 | 100 }  ->  { alerts, next }
export const evaluateAlerts = (budgets, stored = {}, monthKey) => {
  const next = {}
  const alerts = []
  for (const b of budgets) {
    const key = `${b.category.toLowerCase()}:${monthKey}`
    const level = levelOf(b.spent, b.limit)
    const before = stored[key] ?? 0
    // Never lower the remembered level within a month (e.g. after deleting a row),
    // so crossing again later doesn't re-announce.
    next[key] = Math.max(before, level)
    if (level > before) alerts.push({ ...b, level })
  }
  return { alerts, next }
}
