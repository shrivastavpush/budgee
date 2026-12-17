const { test } = require('node:test')
const assert = require('node:assert/strict')
const { bulkBody } = require('./all.controller')

const id = '65f0000000000000000000aa'
const first = (input) => {
  const r = bulkBody.safeParse(input)
  return r.success ? null : r.error.issues[0].message
}

test('bulk accepts a delete or a recategorize with a category', () => {
  assert.equal(
    first({ action: 'delete', items: [{ id, type: 'expense' }] }),
    null
  )
  assert.equal(
    first({
      action: 'recategorize',
      category: 'Food',
      items: [{ id, type: 'income' }],
    }),
    null
  )
})

test('bulk rejects empty or oversized selections, bad ids and a missing category', () => {
  assert.equal(
    first({ action: 'delete', items: [] }),
    'Select at least one transaction'
  )
  const many = Array.from({ length: 101 }, () => ({ id, type: 'expense' }))
  assert.equal(
    first({ action: 'delete', items: many }),
    'Select up to 100 transactions at a time'
  )
  assert.equal(
    first({ action: 'delete', items: [{ id: 'zz', type: 'expense' }] }),
    'Invalid id'
  )
  assert.equal(
    first({ action: 'recategorize', items: [{ id, type: 'expense' }] }),
    'Choose a category'
  )
  // An operator object where a string is expected never reaches the database.
  assert.ok(
    first({ action: 'delete', items: [{ id: { $ne: null }, type: 'expense' }] })
  )
})
