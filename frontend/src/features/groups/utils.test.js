import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatRange,
  groupSubtitle,
  mergeTransactions,
  withShares,
} from './utils.js'

test('date ranges read naturally', () => {
  assert.equal(formatRange('2026-03-12', '2026-03-18'), '12 Mar – 18 Mar')
  assert.equal(formatRange('2026-03-12', '2026-03-12'), '12 Mar')
  assert.equal(formatRange('2026-03-12', null), 'From 12 Mar')
  assert.equal(formatRange(null, '2026-03-18'), 'Until 18 Mar')
  assert.equal(formatRange(null, null), '')
  assert.equal(groupSubtitle({ kind: 'group' }), 'Group')
  assert.equal(
    groupSubtitle({ kind: 'trip', startDate: '2026-03-12' }),
    'Trip · From 12 Mar'
  )
})

test('shares are whole percents and safe on an empty total', () => {
  const rows = [{ amount: 300 }, { amount: 100 }]
  assert.deepEqual(
    withShares(rows, 400).map((r) => r.share),
    [75, 25]
  )
  assert.deepEqual(
    withShares(rows, 0).map((r) => r.share),
    [0, 0]
  )
})

test('income and expense rows merge newest first', () => {
  const merged = mergeTransactions(
    [
      { _id: 'e1', category: 'Food', amount: 5, date: '2026-03-10' },
      {
        _id: 'e2',
        category: 'Stay',
        amount: 9,
        date: '2026-03-14',
        note: 'Hotel',
      },
    ],
    [{ _id: 'i1', source: 'Refund', amount: 2, date: '2026-03-12' }]
  )
  assert.deepEqual(
    merged.map((m) => [m.id, m.type, m.title]),
    [
      ['e2', 'expense', 'Stay'],
      ['i1', 'income', 'Refund'],
      ['e1', 'expense', 'Food'],
    ]
  )
  assert.equal(merged[0].raw._id, 'e2')
  assert.equal(merged[0].note, 'Hotel') // notes show in a trip's list too
})
