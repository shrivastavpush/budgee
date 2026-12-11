import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dailyBudgetRoom } from './insights.js'

const DEC_10 = new Date(2026, 11, 10)
const bud = (category, spent, limit) => ({ category, spent, limit })

test('daily budget room spreads what is left over the remaining days', () => {
  // 22 days left including the 10th; 6000 - 2200 = 3800 left.
  const s = dailyBudgetRoom(
    [bud('Food', 1200, 3000), bud('Rent', 1000, 3000)],
    DEC_10
  )
  assert.equal(s.daysLeft, 22)
  assert.equal(Math.round(s.perDay), Math.round(3800 / 22))
  assert.equal(s.over, false)
  assert.equal(dailyBudgetRoom([], DEC_10), null)
})

test('daily budget room never goes negative when over budget', () => {
  const s = dailyBudgetRoom([bud('Food', 4000, 3000)], DEC_10)
  assert.equal(s.perDay, 0)
  assert.equal(s.over, true)
})
