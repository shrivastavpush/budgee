import { LOCALE } from '../../shared/utils/locale.js'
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
      label: d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }),
      amount: totals.get(dayKey(d)) || 0,
    })
  }
  return out
}

// Local YYYY-MM-DD (en-CA) so keys match the server's per-user-timezone days.
const localKey = (date) => date.toLocaleDateString('en-CA')

// Zero-filled series for the last `days` days from server rows [{ date, amount }].
export const fillDaily = (rows = [], days = 30) => {
  const byDate = new Map(rows.map((r) => [r.date, r.amount]))
  const today = new Date()
  const out = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i
    )
    out.push({
      label: d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }),
      amount: byDate.get(localKey(d)) || 0,
    })
  }
  return out
}

// Server breakdown rows [{ name, icon, amount }] -> same shape as topBreakdown (adds pct).
export const withShare = (rows = [], total, limit = 5) => {
  const sum = total || rows.reduce((t, r) => t + r.amount, 0)
  return rows
    .slice(0, limit)
    .map((r) => ({ ...r, pct: sum ? (r.amount / sum) * 100 : 0 }))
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

// 'YYYY-MM' -> "December 2026" (month names only; no timezone involved).
export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(LOCALE, {
    month: 'long',
    year: 'numeric',
  })
}

// Every day of a 'YYYY-MM' month from server rows [{ date: 'YYYY-MM-DD', amount }]:
// [{ label: '1', amount }] with zero days filled in.
export const fillMonthDays = (rows = [], key) => {
  const [y, m] = key.split('-').map(Number)
  const byDate = new Map(rows.map((r) => [r.date, r.amount]))
  const days = new Date(y, m, 0).getDate()
  return Array.from({ length: days }, (_, i) => ({
    label: String(i + 1),
    amount: byDate.get(`${key}-${String(i + 1).padStart(2, '0')}`) || 0,
  }))
}
