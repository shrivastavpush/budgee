// Date-range helpers shared by the month stepper and the range dialog.
const pad = (n) => String(n).padStart(2, '0')
export const ymd = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// The caller's IANA zone: the server buckets days and months in it.
export const userTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone

// Local (not UTC) YYYY-MM-DD, `offset` days from today.
export const localDate = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return ymd(d)
}

export const monthRange = (y, m) => ({
  from: ymd(new Date(y, m, 1)),
  to: ymd(new Date(y, m + 1, 0)),
})

// Is from/to exactly one calendar month? -> { y, m } (m is 0-based) or null.
export const monthOf = ({ from, to } = {}) => {
  if (!from || !to) return null
  const [y, m] = from.split('-').map(Number)
  const r = monthRange(y, m - 1)
  return r.from === from && r.to === to ? { y, m: m - 1 } : null
}

// One-tap ranges for the dialog.
export const presets = (now = new Date()) => {
  const y = now.getFullYear()
  const m = now.getMonth()
  const back = new Date(now)
  back.setDate(back.getDate() - 29)
  return [
    { label: 'This month', from: monthRange(y, m).from, to: ymd(now) },
    { label: 'Last month', ...monthRange(y, m - 1) },
    { label: 'Last 30 days', from: ymd(back), to: ymd(now) },
    { label: 'This year', from: `${y}-01-01`, to: ymd(now) },
  ]
}
