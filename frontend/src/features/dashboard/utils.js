// Pure helpers that turn raw transaction lists into chart / breakdown data.

const dayKey = (d) => {
  const date = new Date(d)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

// Daily totals for the last `days` days, including zero days: [{ label, amount }]
export const dailyTotals = (transactions = [], days = 30) => {
  const totals = new Map()
  transactions.forEach((t) => {
    const key = dayKey(t.date)
    totals.set(key, (totals.get(key) || 0) + (t.amount || 0))
  })
  const out = []
  const today = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i
    )
    out.push({
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      amount: totals.get(dayKey(d)) || 0,
    })
  }
  return out
}

// Group by a field (category / source), biggest first, with share of total.
export const topBreakdown = (transactions = [], key, limit = 5) => {
  const groups = new Map()
  let total = 0
  transactions.forEach((t) => {
    const name = t[key] || 'Other'
    const g = groups.get(name) || { name, icon: t.icon, amount: 0 }
    g.amount += t.amount || 0
    groups.set(name, g)
    total += t.amount || 0
  })
  return [...groups.values()]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit)
    .map((g) => ({ ...g, pct: total ? (g.amount / total) * 100 : 0 }))
}

export const greeting = (date = new Date()) => {
  const h = date.getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}
