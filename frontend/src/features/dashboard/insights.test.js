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

test('week recap compares this week with the one before', async () => {
  const { weekRecap } = await import('./insights.js')
  const spend = [
    { date: '2026-12-10', amount: 300 }, // today
    { date: '2026-12-09', amount: 100 },
    { date: '2026-12-02', amount: 200 }, // falls in the 7 days before this week
  ]
  const r = weekRecap(spend, [{ date: '2026-12-08', amount: 1000 }], DEC_10)
  assert.equal(r.spent, 400)
  assert.equal(r.earned, 1000)
  assert.equal(r.net, 600)
  assert.equal(r.spentDelta, 100) // 400 vs 200
  assert.deepEqual(r.top, { date: '2026-12-10', amount: 300 })
  assert.equal(r.noSpendDays, 5) // completed days 12-04..12-09; only the 9th had spending
})

test('week recap streak ignores an unfinished empty today and stops at a gap', async () => {
  const { weekRecap } = await import('./insights.js')
  const day = (date) => ({ date, amount: 1 })
  const r = weekRecap(
    [day('2026-12-09'), day('2026-12-08'), day('2026-12-06')],
    [],
    DEC_10
  )
  assert.equal(r.streak, 2) // 9th and 8th; the 7th is empty
  assert.equal(weekRecap([], [], DEC_10), null)
})
