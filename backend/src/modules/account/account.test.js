const test = require('node:test')
const assert = require('node:assert/strict')
const { createBody, updateBody } = require('./account.schemas')
const { netWorth } = require('./account.logic')

const msg = (r) => r.error.issues[0].message

test('create converts the balance to paise and allows 0', () => {
  const r = createBody.parse({
    name: ' HDFC ',
    kind: 'bank',
    balance: '1250.5',
  })
  assert.deepEqual(r, { name: 'HDFC', kind: 'bank', balanceCents: 125050 })
  assert.equal(
    createBody.parse({ name: 'Card', kind: 'credit', balance: 0 }).balanceCents,
    0
  )
})

test('create rejects bad kind, negative and missing balance', () => {
  assert.equal(
    msg(createBody.safeParse({ name: 'x', kind: 'gold', balance: 1 })),
    'Choose a type'
  )
  assert.equal(
    msg(createBody.safeParse({ name: 'x', kind: 'cash', balance: -5 })),
    'Balance must be more than ₹0'
  )
  assert.equal(
    msg(createBody.safeParse({ name: 'x', kind: 'cash' })),
    'Enter the balance'
  )
})

test('update needs at least one field', () => {
  assert.equal(msg(updateBody.safeParse({})), 'Nothing to change')
  assert.deepEqual(updateBody.parse({ balance: 10 }), { balanceCents: 1000 })
})

test('net worth subtracts credit and loan balances', () => {
  assert.deepEqual(
    netWorth([
      { kind: 'bank', balanceCents: 100000 },
      { kind: 'cash', balanceCents: 5000 },
      { kind: 'credit', balanceCents: 20000 },
    ]),
    { assetsCents: 105000, liabilitiesCents: 20000, netCents: 85000 }
  )
})

test('history query defaults to 90 days and caps at a year', () => {
  const { historyQuery } = require('./account.schemas')
  assert.equal(historyQuery.parse({}).days, 90)
  assert.equal(historyQuery.parse({ days: '30' }).days, 30)
  assert.equal(historyQuery.safeParse({ days: 1000 }).success, false)
  assert.equal(historyQuery.safeParse({ days: 2 }).success, false)
})
