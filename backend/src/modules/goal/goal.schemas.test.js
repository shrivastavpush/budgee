const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createBody, updateBody, moveBody } = require('./goal.schemas')

const first = (schema, input) => {
  const r = schema.safeParse(input)
  return r.success ? null : r.error.issues[0].message
}

test('goal body trims the name, converts the target to paise, parses the deadline', () => {
  const g = createBody.parse({
    name: '  Goa trip ',
    target: '25000.50',
    deadline: '2027-03-01',
  })
  assert.equal(g.name, 'Goa trip')
  assert.equal(g.targetCents, 2500050)
  assert.equal(g.deadline.toISOString(), '2027-03-01T00:00:00.000Z')
})

test('goal body rejects missing names, bad targets and impossible dates', () => {
  assert.equal(first(createBody, { target: 5 }), 'Name is required')
  assert.equal(
    first(createBody, { name: 'x', target: 0 }),
    'Target must be more than ₹0'
  )
  assert.equal(
    first(createBody, { name: 'x', target: 5, deadline: '2027-02-31' }),
    'Choose a valid date'
  )
  assert.equal(
    first(createBody, { name: 'x', target: 5, deadline: '2027-13-45' }),
    'Choose a valid date'
  )
})

test('goal update changes only what is sent, and null clears the deadline', () => {
  assert.deepEqual(updateBody.parse({ deadline: null }), { deadline: null })
  assert.equal(first(updateBody, {}), 'Nothing to change')
})

test('moving money defaults to add and rejects unknown actions', () => {
  assert.deepEqual(moveBody.parse({ amount: 10 }), {
    amountCents: 1000,
    action: 'add',
  })
  assert.equal(
    moveBody.parse({ amount: 10, action: 'withdraw' }).action,
    'withdraw'
  )
  assert.ok(first(moveBody, { amount: 10, action: 'steal' }))
})
