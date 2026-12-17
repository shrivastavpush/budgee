import { test } from 'node:test'
import assert from 'node:assert/strict'
import { goalProgress } from './progress.js'

const NOW = new Date(2026, 11, 10)

test('progress is capped at 100% and reports what is left', () => {
  assert.deepEqual(
    goalProgress({ target: 1000, saved: 250, deadline: null }, NOW),
    { ratio: 0.25, left: 750, done: false, perMonth: null, daysLeft: null }
  )
  const over = goalProgress({ target: 1000, saved: 1500, deadline: null }, NOW)
  assert.equal(over.ratio, 1)
  assert.equal(over.left, 0)
  assert.equal(over.done, true)
})

test('a deadline turns into a monthly amount to set aside', () => {
  // 60 days away = 2 months; 1000 left -> 500 a month.
  const g = goalProgress(
    { target: 1000, saved: 0, deadline: '2027-02-08' },
    NOW
  )
  assert.equal(g.daysLeft, 60)
  assert.equal(g.perMonth, 500)
  // Under a month away: the whole remainder.
  assert.equal(
    goalProgress({ target: 900, saved: 0, deadline: '2026-12-20' }, NOW)
      .perMonth,
    900
  )
  // Past deadline: no pace to suggest.
  assert.equal(
    goalProgress({ target: 900, saved: 0, deadline: '2026-12-01' }, NOW)
      .perMonth,
    null
  )
})
