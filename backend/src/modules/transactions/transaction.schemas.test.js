const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  transactionBody,
  listQuery,
  exportQuery,
  overviewQuery,
} = require('./transaction.schemas')

const income = transactionBody({ field: 'source', label: 'Source' })
const first = (schema, input) => {
  const r = schema.safeParse(input)
  return r.success ? null : r.error.issues[0].message
}

test('body is converted to the shape the model stores', () => {
  const out = income.parse({
    source: '  Salary ',
    amount: '1234.56',
    date: '2026-11-20',
    icon: '🙂',
  })
  assert.equal(out.source, 'Salary')
  assert.equal(out.amountCents, 123456)
  assert.ok(out.date instanceof Date)
  assert.equal(out.date.toISOString().slice(0, 10), '2026-11-20')
  assert.equal(out.icon, '🙂')
  assert.ok(!('amount' in out))
})

test('icon is optional and left out entirely when not sent (edits keep old icons)', () => {
  const out = income.parse({ source: 'x', amount: 1, date: '2026-01-01' })
  assert.ok(!('icon' in out))
})

test('body errors name the offending field', () => {
  const ok = { source: 'x', amount: 5, date: '2026-01-01' }
  assert.equal(first(income, { ...ok, source: '  ' }), 'Source is required')
  assert.equal(
    first(income, { ...ok, source: undefined }),
    'Source is required'
  )
  assert.equal(
    first(income, { ...ok, source: 'x'.repeat(101) }),
    'Source can be up to 100 characters'
  )
  assert.equal(
    first(income, { ...ok, amount: 0 }),
    'Amount must be more than ₹0'
  )
  assert.equal(
    first(income, { ...ok, amount: -3 }),
    'Amount must be more than ₹0'
  )
  assert.equal(
    first(income, { ...ok, amount: 'abc' }),
    'Enter the amount as a number, like 250 or 99.50'
  )
  assert.equal(first(income, { ...ok, amount: null }), 'Enter the amount')
  assert.equal(
    first(income, { ...ok, amount: '90000000000000000000000' }),
    "Amount can't be more than ₹100 crore"
  )
  assert.equal(
    first(income, { ...ok, amount: 0.001 }),
    'Amount must be at least ₹0.01'
  )
  assert.equal(
    first(income, { ...ok, date: 'not a date' }),
    'Choose a valid date'
  )
  assert.equal(first(income, { ...ok, date: null }), 'Choose a valid date')
  assert.equal(
    first(income, { ...ok, icon: 'i'.repeat(201) }),
    'Icon is too long'
  )
})

test('operator objects cannot slip through any field', () => {
  const ok = { source: 'x', amount: 5, date: '2026-01-01' }
  for (const field of ['source', 'amount', 'date']) {
    assert.ok(first(income, { ...ok, [field]: { $ne: null } }), field)
  }
})

test('list query applies defaults, clamps limit, rejects junk', () => {
  assert.deepEqual(listQuery.parse({}), { page: 1, limit: 20, sort: 'newest' })
  assert.equal(listQuery.parse({ limit: '500' }).limit, 100)
  assert.equal(listQuery.parse({ page: '3', limit: '10' }).page, 3)
  assert.ok(first(listQuery, { page: '0' }))
  assert.ok(first(listQuery, { page: 'abc' }))
  assert.ok(first(listQuery, { page: { $gt: 1 } }))
  assert.equal(
    first(listQuery, { from: 'garbage' }),
    'Choose a valid date range'
  )
})

test('export query accepts YYYY-MM-DD bounds', () => {
  assert.deepEqual(
    exportQuery.parse({ from: '2026-01-01', to: '2026-02-01' }),
    {
      from: '2026-01-01',
      to: '2026-02-01',
    }
  )
  assert.equal(first(exportQuery, { to: 'x' }), 'Choose a valid date range')
})

test('overview query clamps days and defaults/guards the timezone', () => {
  assert.deepEqual(overviewQuery.parse({}), { days: 30, tz: 'Asia/Kolkata' })
  assert.equal(overviewQuery.parse({ days: '9999' }).days, 365)
  assert.equal(overviewQuery.parse({ days: '-4' }).days, 1)
  assert.equal(
    overviewQuery.parse({ tz: 'America/New_York' }).tz,
    'America/New_York'
  )
  assert.equal(overviewQuery.parse({ tz: 'Bogus/Zone' }).tz, 'UTC')
})

test('list query: search, amount range (rupees -> paise) and sort', () => {
  const out = listQuery.parse({
    q: '  rent ',
    min: '10.5',
    max: '2000',
    sort: 'highest',
  })
  assert.equal(out.q, 'rent')
  assert.equal(out.min, 1050)
  assert.equal(out.max, 200000)
  assert.equal(out.sort, 'highest')
  assert.equal(listQuery.parse({ min: '0' }).min, 0)
})

test('list query rejects bad search/amount/sort values', () => {
  assert.equal(
    first(listQuery, { q: 'x'.repeat(101) }),
    'Search can be up to 100 characters'
  )
  assert.equal(
    first(listQuery, { min: '-1' }),
    "Minimum amount can't be negative"
  )
  assert.ok(first(listQuery, { max: 'abc' }))
  assert.equal(
    first(listQuery, { sort: 'random' }),
    'Choose a valid sort order'
  )
  assert.ok(first(listQuery, { q: { $ne: '' } }))
})

test('clientId is optional, trimmed and kept only when sent', () => {
  const ok = { source: 'x', amount: 1, date: '2026-01-01' }
  assert.ok(!('clientId' in income.parse(ok)))
  assert.equal(
    income.parse({ ...ok, clientId: ' abc-123 ' }).clientId,
    'abc-123'
  )
  assert.equal(
    first(income, { ...ok, clientId: 'c'.repeat(65) }),
    'Client id is too long'
  )
})

test('overview accepts an explicit from/to month, both or neither', () => {
  const out = overviewQuery.parse({ from: '2026-11-01', to: '2026-11-30' })
  assert.equal(out.from, '2026-11-01')
  assert.equal(out.to, '2026-11-30')
  assert.equal(
    first(overviewQuery, { from: '2026-11-01' }),
    'Choose both a start and an end date'
  )
  assert.equal(
    first(overviewQuery, { from: '2026-12-01', to: '2026-11-01' }),
    'Choose a valid date range'
  )
  assert.equal(
    first(overviewQuery, { from: 'x', to: '2026-11-01' }),
    'Choose a valid date range'
  )
})

test('note is trimmed, optional, capped, and only stored when sent', () => {
  const base = { source: 'Salary', amount: 10, date: '2026-11-20' }
  assert.equal(income.parse({ ...base, note: '  bonus ' }).note, 'bonus')
  assert.equal(income.parse({ ...base, note: '' }).note, '') // clears a saved note
  assert.ok(!('note' in income.parse(base))) // absent: an edit leaves it alone
  assert.match(first(income, { ...base, note: 'x'.repeat(201) }), /200/)
})

test('export accepts the same filters as the list', () => {
  const { exportQuery } = require('./transaction.schemas')
  const r = exportQuery.parse({ q: 'tea', min: '10', max: '500' })
  assert.equal(r.q, 'tea')
  assert.equal(r.min, 1000)
  assert.equal(r.max, 50000)
})
