const xlsx = require('xlsx')
const { toCents } = require('../../utils/money')
const { categoryFromText } = require('./import.categorize')

const MAX_ROWS = 5000
const MAX_NAME = 100
const MAX_NOTE = 200
const HEADER_SCAN_ROWS = 15
const MIN_YEAR = 1990
const MS_DAY = 86400000

// Header names we recognise, in priority order (first listed wins when a sheet has
// several candidates, e.g. both "Category" and "Description").
const HEADERS = {
  date: [
    'date',
    'transactiondate',
    'txndate',
    'valuedate',
    'postingdate',
    'bookingdate',
    'day',
    'when',
  ],
  amount: [
    'amountinr',
    'amountrs',
    'amount',
    'value',
    'sum',
    'total',
    'price',
    'cost',
  ],
  debit: ['debit', 'withdrawal', 'withdrawals', 'paidout', 'moneyout', 'dr'],
  credit: ['credit', 'deposit', 'deposits', 'paidin', 'moneyin', 'cr'],
  type: ['type', 'transactiontype', 'txntype', 'kind', 'drcr', 'crdr'],
  name: [
    'category',
    'source',
    'categoryname',
    'head',
    'payee',
    'merchant',
    'name',
    'title',
    'item',
    'label',
    'description',
    'particulars',
    'narration',
    'details',
  ],
  note: ['note', 'notes', 'remarks', 'remark', 'memo', 'comment', 'comments'],
}
// A description is the label only when there is no category/source column.
const DESCRIPTIONS = new Set([
  'description',
  'particulars',
  'narration',
  'details',
])

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
} // prettier-ignore

const norm = (v) =>
  String(v ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
const text = (v) =>
  String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
const isBlank = (v) => v === '' || v === null || v === undefined

const matchHeader = (cell) => {
  const key = norm(cell)
  if (!key) return null
  for (const [field, names] of Object.entries(HEADERS)) {
    if (names.includes(key)) return field
  }
  return null
}

const firstFilledRow = (grid) =>
  Math.max(
    0,
    grid.findIndex((r) => r.some((c) => !isBlank(c)))
  )

// Finds the header row and maps each field to a column index.
const findColumns = (grid) => {
  let best = null
  for (let r = 0; r < Math.min(grid.length, HEADER_SCAN_ROWS); r++) {
    const found = {}
    grid[r].forEach((cell, c) => {
      const field = matchHeader(cell)
      if (!field) return
      const rank = HEADERS[field].indexOf(norm(cell))
      if (!found[field] || rank < found[field].rank) found[field] = { c, rank }
    })
    const score = Object.keys(found).length
    if (found.date && (found.amount || found.debit || found.credit)) {
      if (!best || score > best.score) best = { row: r, score, found }
    }
  }
  if (!best) return null
  const cols = {}
  for (const [field, { c }] of Object.entries(best.found)) cols[field] = c
  // With a category/source column, a description column becomes the note.
  if (cols.name !== undefined && cols.note === undefined) {
    const named = DESCRIPTIONS.has(norm(grid[best.row][cols.name]))
    const desc = grid[best.row].findIndex((h) => DESCRIPTIONS.has(norm(h)))
    if (!named && desc >= 0) cols.note = desc
  }
  // Only a narration column (no category/source): split it into category + note.
  const textOnly =
    cols.name !== undefined && DESCRIPTIONS.has(norm(grid[best.row][cols.name]))
  return { headerRow: best.row, cols, textOnly }
}

const validDay = (y, m, d) => {
  const t = Date.UTC(y, m - 1, d)
  const date = new Date(t)
  const max = Date.now() + 366 * MS_DAY
  return date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d &&
    y >= MIN_YEAR &&
    t <= max
    ? date
    : null
}
const fullYear = (y) => (y < 100 ? 2000 + y : y)

// Splits "03/04/2024" style text so we can decide day-first or month-first per file.
const numericParts = (s) => {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?:\D.*)?$/.exec(s)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

// India writes day first; only switch to month-first when the file proves it.
const detectOrder = (values) => {
  let dayFirst = false
  let monthFirst = false
  for (const v of values) {
    const p = typeof v === 'string' ? numericParts(v.trim()) : null
    if (!p) continue
    if (p[0] > 12) dayFirst = true
    if (p[1] > 12) monthFirst = true
  }
  return monthFirst && !dayFirst ? 'mdy' : 'dmy'
}

const parseDate = (v, order) => {
  if (isBlank(v)) return null
  if (v instanceof Date) {
    return validDay(v.getFullYear(), v.getMonth() + 1, v.getDate())
  }
  if (typeof v === 'number') {
    // Excel serial day (1900 system); round away timezone fuzz on midnight values.
    if (v < 20000 || v > 80000) return null
    const frac = v - Math.floor(v)
    const day = frac > 0.7 || frac < 0.3 ? Math.round(v) : Math.floor(v)
    const d = new Date(Math.round((day - 25569) * MS_DAY))
    return validDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
  }
  const s = text(v)
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\D.*)?$/.exec(s)
  if (m) return validDay(Number(m[1]), Number(m[2]), Number(m[3]))
  const p = numericParts(s)
  if (p) {
    const [a, b, y] = p
    return order === 'mdy'
      ? validDay(fullYear(y), a, b)
      : validDay(fullYear(y), b, a)
  }
  // 12 Jan 2024, 12-Jan-24
  m = /^(\d{1,2})[\s\-/.,]*([a-z]{3})[a-z]*[\s\-/.,]*(\d{2}|\d{4})\b/i.exec(s)
  if (m && MONTHS[m[2].toLowerCase()]) {
    return validDay(
      fullYear(Number(m[3])),
      MONTHS[m[2].toLowerCase()],
      Number(m[1])
    )
  }
  // Jan 12, 2024
  m =
    /^([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{2}|\d{4})\b/i.exec(
      s
    )
  if (m && MONTHS[m[1].toLowerCase()]) {
    return validDay(
      fullYear(Number(m[3])),
      MONTHS[m[1].toLowerCase()],
      Number(m[2])
    )
  }
  return null
}

// "₹1,23,456.50", "(450)", "450 Dr", "-450" -> { value, negative, side }.
const parseAmount = (v) => {
  if (isBlank(v)) return null
  if (typeof v === 'number') {
    return Number.isFinite(v)
      ? { value: Math.abs(v), negative: v < 0, side: null }
      : null
  }
  let s = text(v)
  let negative = false
  let side = null
  if (/^\(.*\)$/.test(s)) {
    negative = true
    s = s.slice(1, -1)
  }
  const tail = /\s*(cr|dr)\.?$/i.exec(s) ?? /^(cr|dr)\.?\s*/i.exec(s)
  if (tail) {
    side = tail[1].toLowerCase()
    s = s.replace(tail[0], '')
  }
  s = s.replace(/(inr|rs\.?|₹|\$|€|£)/gi, '').replace(/[\s,]/g, '')
  if (s.startsWith('-') || s.endsWith('-')) negative = true
  s = s.replace(/-/g, '')
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  return { value: Number(s), negative, side }
}

const INCOME_WORDS =
  /^(income|credit|cr|deposit|in|inflow|received|earning|salary)/
const EXPENSE_WORDS =
  /^(expense|debit|dr|withdraw|out|outflow|spent|paid|payment|purchase)/
const typeFromWord = (v) => {
  const s = norm(v)
  if (!s) return null
  if (INCOME_WORDS.test(s)) return 'income'
  if (EXPENSE_WORDS.test(s)) return 'expense'
  return null
}

// "  FOOD  &  drinks " -> "Food & drinks" for new names; existing categories keep their
// own spelling later (category.service matches case-insensitively).
const tidyName = (v) => {
  let s = text(v).slice(0, MAX_NAME)
  if (s.length > 1 && (s === s.toUpperCase() || s === s.toLowerCase())) {
    s = s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
  }
  return s
}

const readGrid = (buffer) => {
  // A zip is an .xlsx. Anything else is CSV, which SheetJS would read as Latin-1, so
  // decode it as UTF-8 ourselves (keeps the ₹ sign and accented names intact).
  const isZip = buffer[0] === 0x50 && buffer[1] === 0x4b
  const wb = isZip
    ? xlsx.read(buffer, { type: 'buffer', raw: true })
    : xlsx.read(buffer.toString('utf8').replace(/^\uFEFF/, ''), {
        type: 'string',
        raw: true,
      })
  const ws = wb.Sheets[wb.SheetNames[0]]
  if (!ws) return []
  return xlsx.utils.sheet_to_json(ws, {
    header: 1,
    raw: true,
    defval: '',
    blankrows: false,
  })
}

/**
 * Turns a CSV/XLSX file into uniform rows:
 *   { row, type: 'income'|'expense', name, amountCents, date (UTC midnight), note }
 * Columns are found by header name, dates are normalised (day-first unless the file
 * proves otherwise), amounts are cleaned, and income/expense is worked out from a type
 * column, debit/credit columns, Cr/Dr markers or the sign, falling back to defaultType.
 */
const parseTransactions = (
  buffer,
  { defaultType = 'expense', mapping } = {}
) => {
  let grid
  try {
    grid = readGrid(buffer)
  } catch {
    return { error: "That file couldn't be read. Use a .csv or .xlsx file" }
  }
  let found = findColumns(grid)
  if (mapping) {
    // The user picked the columns themselves (headers weren't recognised).
    const headerRow = found?.headerRow ?? firstFilledRow(grid)
    const named =
      mapping.name !== undefined &&
      DESCRIPTIONS.has(norm(grid[headerRow]?.[mapping.name]))
    found = { headerRow, cols: mapping, textOnly: named }
  }
  const usable = found?.cols
  if (
    !usable ||
    usable.date === undefined ||
    (usable.amount === undefined &&
      usable.debit === undefined &&
      usable.credit === undefined)
  ) {
    const headerRow = firstFilledRow(grid)
    return {
      error:
        "Couldn't tell which columns are the date and amount. Choose them below",
      needsMapping: {
        headers: (grid[headerRow] ?? []).map(
          (h, i) => text(h) || `Column ${i + 1}`
        ),
        sample: grid.slice(headerRow + 1, headerRow + 4),
      },
    }
  }
  const { headerRow, cols, textOnly } = found
  const body = grid
    .slice(headerRow + 1)
    .filter((r) => r.some((c) => !isBlank(c)))
  if (body.length > MAX_ROWS) {
    return {
      error: `That file has more than ${MAX_ROWS} rows. Split it and import in parts`,
    }
  }
  if (body.length === 0) return { error: 'That file has no rows to import' }

  const order = detectOrder(body.map((r) => r[cols.date]))
  const cell = (r, field) => (cols[field] === undefined ? '' : r[cols[field]])
  // If the file marks outgoing money with minus signs, the sign tells income from expense.
  const signed = body.some((r) => parseAmount(cell(r, 'amount'))?.negative)

  const rows = []
  const skipped = []
  body.forEach((r, i) => {
    const line = headerRow + i + 2 // 1-based, as shown in a spreadsheet
    const date = parseDate(cell(r, 'date'), order)
    if (!date) return skipped.push({ line, reason: 'Date not recognised' })

    let amount = parseAmount(cell(r, 'amount'))
    let type = typeFromWord(cell(r, 'type'))
    if (cols.debit !== undefined || cols.credit !== undefined) {
      const debit = parseAmount(cell(r, 'debit'))
      const credit = parseAmount(cell(r, 'credit'))
      if (debit?.value) {
        amount = debit
        type ??= 'expense'
      } else if (credit?.value) {
        amount = credit
        type ??= 'income'
      }
    }
    if (!amount || !amount.value) {
      return skipped.push({ line, reason: 'Amount missing or not a number' })
    }
    const amountCents = toCents(amount.value)
    if (!amountCents)
      return skipped.push({ line, reason: 'Amount out of range' })

    if (!type && amount.side) type = amount.side === 'cr' ? 'income' : 'expense'
    if (!type && signed) type = amount.negative ? 'expense' : 'income'
    const guessed = !type
    type ??= defaultType

    // A narration becomes a short category plus the full text as the note.
    const label = text(cell(r, 'name'))
    const name = textOnly ? categoryFromText(label, type) : tidyName(label)
    const note = text(cell(r, 'note') || (textOnly ? label : '')).slice(
      0,
      MAX_NOTE
    )
    rows.push({
      line,
      type,
      guessed,
      name: name || 'Uncategorized',
      amountCents,
      date,
      note,
    })
  })

  return {
    rows,
    skipped,
    split: textOnly,
    dateOrder: order,
    signed,
    // Slash dates like 03/04/2024 read both ways, so tell the user which we chose.
    ambiguousDates: body.some((r) => {
      const p =
        typeof r[cols.date] === 'string'
          ? numericParts(r[cols.date].trim())
          : null
      return p && p[0] <= 12 && p[1] <= 12 && p[0] !== p[1]
    }),
    columns: Object.fromEntries(
      Object.entries(cols).map(([f, c]) => [f, text(grid[headerRow][c])])
    ),
  }
}

module.exports = { parseTransactions, parseDate, parseAmount, MAX_ROWS }
