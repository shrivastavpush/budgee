import test from 'node:test'
import assert from 'node:assert/strict'
import { findDuplicate } from './duplicates.js'

const rows = [
  { name: 'Chai', amount: 20, date: '2026-12-20T00:00:00' },
  { name: 'Rent', amount: 9000, date: '2026-12-01T00:00:00' },
]

test('same name, amount and day is a duplicate (case and spacing ignored)', () => {
  const dup = findDuplicate(rows, {
    name: ' chai ',
    amount: '20',
    date: '2026-12-20',
  })
  assert.equal(dup, rows[0])
})

test('a different amount, day or name is not', () => {
  const e = { name: 'Chai', amount: 20, date: '2026-12-20' }
  assert.equal(findDuplicate(rows, { ...e, amount: 25 }), null)
  assert.equal(findDuplicate(rows, { ...e, date: '2026-12-21' }), null)
  assert.equal(findDuplicate(rows, { ...e, name: 'Tea' }), null)
  assert.equal(
    findDuplicate(rows, { name: '', amount: 20, date: e.date }),
    null
  )
})
