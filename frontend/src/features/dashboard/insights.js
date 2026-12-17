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

const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayAt = (now, offset) =>
  ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset))

// "Your week" from the dashboard's daily totals ([{ date, amount }], sparse): the last
// 7 days (today included) against the 7 before, days without spending, the biggest
// spending day and the current logging streak (days in a row with any entry; today
// doesn't break it until it is over). Null when there is nothing to show.
export const weekRecap = (
  expenseDaily = [],
  incomeDaily = [],
  now = new Date()
) => {
  const spend = new Map(expenseDaily.map((d) => [d.date, d.amount]))
  const earn = new Map(incomeDaily.map((d) => [d.date, d.amount]))
  const total = (map, from, to) => {
    let t = 0
    for (let o = from; o <= to; o++) t += map.get(dayAt(now, o)) ?? 0
    return t
  }
  const spent = total(spend, 0, 6)
  const earned = total(earn, 0, 6)
  const before = total(spend, 7, 13)

  let noSpendDays = 0 // completed days only: today may still get an expense
  let top = null
  for (let o = 0; o <= 6; o++) {
    const date = dayAt(now, o)
    const amount = spend.get(date) ?? 0
    if (o > 0 && !amount) noSpendDays++
    if (amount > (top?.amount ?? 0)) top = { date, amount }
  }

  const logged = (o) => spend.has(dayAt(now, o)) || earn.has(dayAt(now, o))
  let streak = 0
  for (let o = logged(0) ? 0 : 1; logged(o); o++) streak++

  if (!spent && !earned && !streak) return null
  return {
    spent,
    earned,
    net: earned - spent,
    spentDelta:
      before > 0 ? Math.round(((spent - before) / before) * 100) : null,
    noSpendDays,
    top,
    streak,
  }
}

const median = (values) => {
  const s = [...values].sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

// Plain-language readouts from numbers the dashboard already has:
//  - forecast: this month's pace projected to month end, and vs last month;
//  - unusual:  a day in the last week that cost 3x a typical spending day;
//  - top:      one category taking 40%+ of the last 30 days.
// `months` is newest first ({ expense }); `expenses` is the 30-day block
// ({ total, daily: [{ date, amount }], breakdown: [{ name, amount }] }).
// Each part is null when there is not enough data to say anything honest.
export const monthInsights = (months = [], expenses, now = new Date()) => {
  const day = now.getDate()
  const spent = months[0]?.expense ?? 0
  const last = months[1]?.expense ?? 0
  let forecast = null
  if (day >= 5 && spent > 0) {
    const projected = Math.round((spent / day) * daysInMonth(now))
    forecast = {
      projected,
      vsLast: last > 0 ? Math.round(((projected - last) / last) * 100) : null,
    }
  }

  const daily = (expenses?.daily ?? []).filter((d) => d.amount > 0)
  let unusual = null
  if (daily.length >= 7) {
    const typical = median(daily.map((d) => d.amount))
    const recent = new Set(Array.from({ length: 7 }, (_, o) => dayAt(now, o)))
    const peak = daily
      .filter((d) => recent.has(d.date) && d.amount >= typical * 3)
      .sort((a, b) => b.amount - a.amount)[0]
    if (peak) unusual = { date: peak.date, amount: peak.amount, typical }
  }

  const lead = expenses?.breakdown?.[0]
  const share =
    lead && expenses.total ? (lead.amount / expenses.total) * 100 : 0
  const top = share >= 40 ? { name: lead.name, pct: Math.round(share) } : null

  return forecast || unusual || top ? { forecast, unusual, top } : null
}
