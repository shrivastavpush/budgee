const { test } = require('node:test')
const assert = require('node:assert/strict')
const { markDuplicates } = require('./import.duplicates')

const date = (value) => new Date(value)

test('marks exact repeats once and preserves possible-duplicate matching', () => {
  const rows = [
    {
      name: 'Food',
      amountCents: 5000,
      date: date('2026-01-02T00:00:00.000Z'),
    },
    {
      name: 'food',
      amountCents: 5000,
      date: date('2026-01-02T00:00:00.000Z'),
    },
    {
      name: 'Snacks',
      amountCents: 7500,
      date: date('2026-01-02T00:00:00.000Z'),
    },
    {
      name: 'Snacks',
      amountCents: 7500,
      date: date('2026-01-02T00:00:00.000Z'),
    },
  ]
  const existing = [
    {
      category: 'Food',
      amountCents: 5000,
      date: date('2026-01-02T14:00:00.000Z'),
    },
    {
      category: 'Other',
      amountCents: 7500,
      date: date('2026-01-01T23:00:00.000Z'),
    },
  ]

  markDuplicates(rows, existing, 'category')

  assert.equal(rows[0].duplicate, true)
  assert.equal(rows[1].duplicate, undefined)
  assert.equal(rows[2].maybe, true)
  assert.equal(rows[3].maybe, undefined)
})

test('consumes exact matches before looking for possible duplicates', () => {
  const rows = [
    {
      name: 'Food',
      amountCents: 5000,
      date: date('2026-01-02T00:00:00.000Z'),
    },
    {
      name: 'Other',
      amountCents: 5000,
      date: date('2026-01-02T00:00:00.000Z'),
    },
  ]
  const existing = [
    {
      category: 'Food',
      amountCents: 5000,
      date: date('2026-01-02T00:00:00.000Z'),
    },
    {
      category: 'Drinks',
      amountCents: 5000,
      date: date('2026-01-02T14:00:00.000Z'),
    },
  ]

  markDuplicates(rows, existing, 'category')

  assert.equal(rows[0].duplicate, true)
  assert.equal(rows[1].maybe, true)
})
