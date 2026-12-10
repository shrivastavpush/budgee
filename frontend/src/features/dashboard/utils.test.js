import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  dailyTotals,
  fillDaily,
  greeting,
  topBreakdown,
  withShare,
} from './utils.js'

test('dailyTotals returns one row per day, zero-filled, summing same-day amounts', () => {
  const now = new Date()
  const rows = dailyTotals(
    [
      { date: now, amount: 100 },
      { date: now, amount: 50 },
    ],
    7
  )
  assert.equal(rows.length, 7)
  assert.equal(rows.at(-1).amount, 150)
  assert.equal(rows[0].amount, 0)
})

test('topBreakdown ranks groups and computes share of total', () => {
  const items = topBreakdown(
    [
      { category: 'Food', amount: 30 },
      { category: 'Rent', amount: 60 },
      { category: 'Food', amount: 10 },
    ],
    'category'
  )
  assert.deepEqual(
    items.map((i) => [i.name, i.amount, Math.round(i.pct)]),
    [
      ['Rent', 60, 60],
      ['Food', 40, 40],
    ]
  )
})

test('topBreakdown respects the limit and handles empty input', () => {
  assert.deepEqual(topBreakdown([], 'category'), [])
  const many = Array.from({ length: 8 }, (_, i) => ({
    category: `c${i}`,
    amount: i + 1,
  }))
  assert.equal(topBreakdown(many, 'category', 3).length, 3)
})

test('greeting follows the time of day', () => {
  assert.equal(greeting(new Date(2026, 0, 1, 8)), 'Good morning')
  assert.equal(greeting(new Date(2026, 0, 1, 14)), 'Good afternoon')
  assert.equal(greeting(new Date(2026, 0, 1, 21)), 'Good evening')
})

test('fillDaily zero-fills the window and keys rows by local date', () => {
  const today = new Date()
  const key = today.toLocaleDateString('en-CA')
  const rows = fillDaily([{ date: key, amount: 250 }], 5)
  assert.equal(rows.length, 5)
  assert.equal(rows.at(-1).amount, 250)
  assert.equal(rows[0].amount, 0)
})

test('withShare uses the window total, not just the listed rows', () => {
  const out = withShare(
    [
      { name: 'Rent', amount: 50 },
      { name: 'Food', amount: 25 },
    ],
    200
  )
  assert.deepEqual(
    out.map((r) => [r.name, r.pct]),
    [
      ['Rent', 25],
      ['Food', 12.5],
    ]
  )
})

import { fillMonthDays, monthLabel } from './utils.js'

test('monthLabel names the month; fillMonthDays covers every day', () => {
  assert.equal(monthLabel('2026-02'), 'February 2026')
  const days = fillMonthDays(
    [
      { date: '2026-02-03', amount: 40 },
      { date: '2026-02-28', amount: 5 },
    ],
    '2026-02'
  )
  assert.equal(days.length, 28)
  assert.deepEqual(days[2], { label: '3', amount: 40 })
  assert.equal(days[27].amount, 5)
  assert.equal(days[0].amount, 0)
  assert.equal(fillMonthDays([], '2028-02').length, 29) // leap year
})
