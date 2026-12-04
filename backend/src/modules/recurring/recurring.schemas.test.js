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
    'Type must be income or expense'
  )
  assert.equal(first(createBody, { ...ok, name: ' ' }), 'Name is required')
  assert.equal(
    first(createBody, { ...ok, amount: 0 }),
    'Amount must be a number greater than 0'
  )
  assert.equal(
    first(createBody, { ...ok, frequency: 'hourly' }),
    'Frequency must be daily, weekly, monthly or yearly'
  )
  assert.equal(
    first(createBody, { ...ok, startDate: 'nope' }),
    'A valid start date is required'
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
    'End date must be on or after the start date'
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
  assert.equal(first(updateBody, {}), 'Nothing to update')
  assert.ok(first(updateBody, { active: 'yes' }))
  assert.match(first(updateBody, { note: 'x'.repeat(201) }), /200/)
})
