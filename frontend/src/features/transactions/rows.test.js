import test from 'node:test'
import assert from 'node:assert/strict'
import { toRow } from './rows.js'

test('toRow names a row from its category or source and keeps the note', () => {
  const e = toRow(
    { _id: 'a', category: 'Food', amount: 5, note: 'Lunch' },
    'expense'
  )
  assert.deepEqual(
    [e.id, e.title, e.type, e.note],
    ['a', 'Food', 'expense', 'Lunch']
  )
  assert.equal(
    toRow({ _id: 'b', source: 'Pay', amount: 9 }, 'income').title,
    'Pay'
  )
  assert.equal(
    toRow({ _id: 'c', name: 'Mixed', amount: 1 }, 'expense').title,
    'Mixed'
  )
})
