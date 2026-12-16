const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createBody, updateBody } = require('./recurring.schemas')

const today = () => new Date().toISOString().slice(0, 10)
const plusDays = (n) =>
  new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
const first = (schema, input) => {
  const r = schema.safeParse(input)
  return r.success ? null : r.error.issues[0].message
}
const ok = {
  type: 'expense',
  name: 'Rent',
  amount: '18000',
  frequency: 'monthly',
  startDate: today(),
}

test('create: builds the stored rule (paise, UTC start, anchor day)', () => {
  const out = createBody.parse({
    ...ok,
    note: '  Monthly rent  ',
    startDate: '2030-03-31',
    endDate: '2030-12-31',
  })
  assert.equal(out.amountCents, 1800000)
  assert.equal(out.anchorDay, 31)
  assert.equal(out.nextRunAt.toISOString(), '2030-03-31T00:00:00.000Z')
  assert.equal(out.endDate.toISOString(), '2030-12-31T00:00:00.000Z')
  assert.equal(out.icon, '')
  assert.equal(out.note, 'Monthly rent')
})

test('create: field-specific errors', () => {
  assert.equal(
    first(createBody, { ...ok, type: 'loan' }),
    'Choose income or expense'
  )
  assert.equal(first(createBody, { ...ok, name: ' ' }), 'Name is required')
  assert.equal(
    first(createBody, { ...ok, amount: 0 }),
    'Amount must be more than ₹0'
  )
  assert.equal(
    first(createBody, { ...ok, frequency: 'hourly' }),
    'Choose how often it repeats'
  )
  assert.equal(
    first(createBody, { ...ok, startDate: 'nope' }),
    'Choose a valid start date'
  )
})

test('create: past start dates are refused, today and the future are fine', () => {
  assert.equal(
    first(createBody, { ...ok, startDate: plusDays(-5) }),
    "Start date can't be in the past"
  )
  assert.equal(first(createBody, ok), null)
  assert.equal(first(createBody, { ...ok, startDate: plusDays(10) }), null)
})

test('create: end date cannot precede the start date', () => {
  assert.equal(
    first(createBody, { ...ok, startDate: plusDays(10), endDate: plusDays(5) }),
    "End date can't be before the start date"
  )
})

test('create: operator objects are rejected', () => {
  assert.ok(first(createBody, { ...ok, name: { $ne: '' } }))
  assert.ok(first(createBody, { ...ok, amount: { $gt: 0 } }))
})

test('update: partial changes, paise conversion, nothing-to-update guard', () => {
  assert.deepEqual(updateBody.parse({ active: false }), { active: false })
  assert.deepEqual(updateBody.parse({ amount: '10.5' }), { amountCents: 1050 })
  assert.equal(updateBody.parse({ endDate: null }).endDate, null)
  assert.deepEqual(updateBody.parse({ note: '  renewal  ' }), {
    note: 'renewal',
  })
  assert.equal(updateBody.parse({ note: '' }).note, '')
  assert.equal(first(updateBody, {}), 'Change at least one thing to save')
  assert.ok(first(updateBody, { active: 'yes' }))
  assert.match(first(updateBody, { note: 'x'.repeat(201) }), /200/)
})

test('create: backfill allows a past start, capped at 366 entries', () => {
  const past = { ...ok, startDate: plusDays(-90), backfill: true }
  assert.equal(first(createBody, past), null)
  assert.equal(
    createBody.parse(past).nextRunAt.toISOString().slice(0, 10),
    plusDays(-90)
  )
  assert.match(
    first(createBody, {
      ...ok,
      frequency: 'daily',
      startDate: plusDays(-800),
      backfill: true,
    }),
    /more than 366 past entries/
  )
})

test('create: skipPast moves a past start to the next occurrence', () => {
  const out = createBody.parse({
    ...ok,
    frequency: 'weekly',
    startDate: plusDays(-10),
    skipPast: true,
  })
  const run = out.nextRunAt.toISOString().slice(0, 10)
  assert.ok(run >= plusDays(-1) && run <= plusDays(7), run)
})

test('create: alreadyRecorded starts at the next occurrence', () => {
  const out = createBody.parse({
    ...ok,
    startDate: '2030-01-31',
    alreadyRecorded: true,
  })
  assert.equal(out.nextRunAt.toISOString().slice(0, 10), '2030-02-28')
  // A past start whose next occurrence is still ahead needs no backfill.
  assert.equal(
    first(createBody, {
      ...ok,
      frequency: 'yearly',
      startDate: plusDays(-10),
      alreadyRecorded: true,
    }),
    null
  )
})
