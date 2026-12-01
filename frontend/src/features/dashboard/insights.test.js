import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildInsights, safeToSpend } from './insights.js'

const DEC_10 = new Date(2026, 11, 10)
const bud = (category, spent, limit) => ({ category, spent, limit })

test('safe to spend spreads what is left over the remaining days', () => {
  // 22 days left including the 10th; 6000 - 2200 = 3800 left.
  const s = safeToSpend(
    [bud('Food', 1200, 3000), bud('Rent', 1000, 3000)],
    DEC_10
  )
  assert.equal(s.daysLeft, 22)
  assert.equal(Math.round(s.perDay), Math.round(3800 / 22))
  assert.equal(s.over, false)
  assert.equal(safeToSpend([], DEC_10), null)
})

test('safe to spend never goes negative when over budget', () => {
  const s = safeToSpend([bud('Food', 4000, 3000)], DEC_10)
  assert.equal(s.perDay, 0)
  assert.equal(s.over, true)
})

test('over and near budgets come first, capped at three', () => {
  const out = buildInsights(
    {
      budgets: [bud('Food', 1500, 1000), bud('Fun', 850, 1000)],
      weekDelta: 40,
      topCategories: [{ name: 'Rent', pct: 60 }],
    },
    DEC_10
  )
  assert.equal(out.length, 3)
  assert.match(out[0].text, /Food is over budget by ₹500/)
  assert.match(out[1].text, /Fun is at 85%/)
})

test('quiet when there is nothing to say', () => {
  assert.deepEqual(buildInsights({}, DEC_10), [])
})
