// Turns a line like "coffee 120 yesterday" or "salary 85k" into a transaction.
// Pure text parsing (no network, no library): amount, date, type and name.

const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
]
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const MULTIPLIERS = {
  k: 1e3,
  l: 1e5,
  lac: 1e5,
  lakh: 1e5,
  lakhs: 1e5,
  cr: 1e7,
  crore: 1e7,
}

const INCOME_WORDS =
  /\b(salary|salaries|bonus|refund|cashback|interest|dividends?|freelance|income|received|credited|stipend|wages?|payroll|paycheck|commission|reimbursement)\b/i

const ymd = (d) => d.toLocaleDateString('en-CA')
const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

const label = (d, today) => {
  const diff = Math.round((today - d) / 864e5)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  })
}

// Finds a date phrase, returns { date, text } with the phrase removed.
const takeDate = (text, today) => {
  const grab = (re, toDate) => {
    const m = text.match(re)
    if (!m) return null
    const date = toDate(m)
    if (!date) return null
    return { date, text: text.replace(m[0], ' ') }
  }
  return (
    grab(/\bday before yesterday\b/i, () => addDays(today, -2)) ||
    grab(/\byesterday\b|\byest\b/i, () => addDays(today, -1)) ||
    grab(/\btoday\b/i, () => today) ||
    grab(/\b(\d{1,2})\s+days?\s+ago\b/i, (m) =>
      addDays(today, -Number(m[1]))
    ) ||
    grab(/\b(?:on\s+|last\s+)?(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/i, (m) => {
      const want = DAYS.indexOf(m[1].toLowerCase())
      let back = (today.getDay() - want + 7) % 7
      if (back === 0 && /last/i.test(m[0])) back = 7
      return addDays(today, -back)
    }) ||
    grab(
      new RegExp(
        `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS.join('|')})[a-z]*\\b`,
        'i'
      ),
      (m) => fromDayMonth(Number(m[1]), m[2], today)
    ) ||
    grab(
      new RegExp(
        `\\b(${MONTHS.join('|')})[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`,
        'i'
      ),
      (m) => fromDayMonth(Number(m[2]), m[1], today)
    )
  )
}

const fromDayMonth = (day, mon, today) => {
  if (day < 1 || day > 31) return null
  const month = MONTHS.indexOf(mon.toLowerCase().slice(0, 3))
  let d = new Date(today.getFullYear(), month, day)
  if (d.getMonth() !== month) return null // e.g. 31 feb
  if (d > today) d = new Date(today.getFullYear() - 1, month, day)
  return d
}

// Picks the amount: a number with a currency mark or k/lakh suffix wins,
// otherwise the last number in the line.
const takeAmount = (text) => {
  const re =
    /(₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakhs?|lac|cr|crore|l)?(?![a-z\d])/gi
  const hits = [...text.matchAll(re)].filter((m) => !/^,|,$/.test(m[2]))
  if (!hits.length) return null
  const strong = hits.filter((m) => m[1] || m[3])
  const m = (strong.length ? strong : hits).at(-1)
  const base = Number(m[2].replace(/,/g, ''))
  const mult = m[3] ? MULTIPLIERS[m[3].toLowerCase()] : 1
  return {
    amount: Math.round(base * mult * 100) / 100,
    text: text.replace(m[0], ' '),
  }
}

const FILLER =
  /^(?:spent|paid|pay|bought|buy|got|received|credited|on|for|at|of|to)\b\s*/i
const FILLER_END = /\s*\b(?:spent|paid|on|for|at|of|to)$/i

export const parseQuickEntry = (input, now = new Date()) => {
  const today = startOfDay(now)
  let text = String(input ?? '').trim()
  const plus = text.startsWith('+')
  text = text.replace(/^[+-]\s*/, '')

  const dated = takeDate(text, today)
  const date = dated?.date ?? today
  if (dated) text = dated.text

  const found = takeAmount(text)
  const amount = found?.amount ?? null
  if (found) text = found.text

  const type = plus || INCOME_WORDS.test(input ?? '') ? 'income' : 'expense'

  let name = text.replace(/\s+/g, ' ').trim()
  for (let i = 0; i < 3; i++)
    name = name.replace(FILLER, '').replace(FILLER_END, '').trim()
  name = name.replace(/[,.\-–]+$/, '').trim()
  if (name) name = name[0].toUpperCase() + name.slice(1)

  return {
    amount,
    name: name || null,
    type,
    date: ymd(date),
    dateLabel: label(date, today),
    complete: Boolean(amount && amount > 0 && name),
  }
}
