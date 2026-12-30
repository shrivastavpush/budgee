const test = require('node:test')
const assert = require('node:assert/strict')
const { computeAllowance } = require('./allowance.logic')

const base = {
  amountCents: 100000,
  startDate: '2026-03-01',
  endDate: '2026-03-10',
}

test('day one: the budget is split evenly over every day', () => {
  const a = computeAllowance({ ...base, today: '2026-03-01', spentByDay: {} })
  assert.equal(a.state, 'active')
  assert.equal(a.daysLeft, 10)
  assert.equal(a.todayLimitCents, 10000)
  assert.equal(a.todayLeftCents, 10000)
})

test('unspent money rolls forward and overspending shrinks tomorrow', () => {
  const saved = computeAllowance({
    ...base,
    today: '2026-03-02',
    spentByDay: { '2026-03-01': 4000 },
  })
  assert.equal(saved.todayLimitCents, Math.floor(96000 / 9))
  const over = computeAllowance({
    ...base,
    today: '2026-03-02',
    spentByDay: { '2026-03-01': 28000 },
  })
  assert.equal(over.todayLimitCents, 8000)
})

test("today's spending reduces what's left today, not today's limit", () => {
  const a = computeAllowance({
    ...base,
    today: '2026-03-01',
    spentByDay: { '2026-03-01': 2500 },
  })
  assert.equal(a.todayLimitCents, 10000)
  assert.equal(a.todayLeftCents, 7500)
  assert.equal(a.leftCents, 97500)
  assert.equal(a.spentTodayCents, 2500)
})

test('days outside the period are ignored', () => {
  const a = computeAllowance({
    ...base,
    today: '2026-03-05',
    spentByDay: {
      '2026-02-28': 99999,
      '2026-03-11': 99999,
      '2026-03-04': 1000,
    },
  })
  assert.equal(a.spentCents, 1000)
})

test('before the period starts and after it ends', () => {
  const up = computeAllowance({ ...base, today: '2026-02-20', spentByDay: {} })
  assert.equal(up.state, 'upcoming')
  assert.equal(up.daysLeft, 10)
  const done = computeAllowance({
    ...base,
    today: '2026-03-12',
    spentByDay: { '2026-03-03': 30000 },
  })
  assert.equal(done.state, 'ended')
  assert.equal(done.daysLeft, 0)
  assert.equal(done.todayLimitCents, 0)
  assert.equal(done.leftCents, 70000)
})

test('last day gets everything that remains, overspent goes negative', () => {
  const last = computeAllowance({
    ...base,
    today: '2026-03-10',
    spentByDay: { '2026-03-05': 90000 },
  })
  assert.equal(last.daysLeft, 1)
  assert.equal(last.todayLimitCents, 10000)
  const over = computeAllowance({
    ...base,
    today: '2026-03-10',
    spentByDay: { '2026-03-05': 120000 },
  })
  assert.equal(over.todayLimitCents, -20000)
})
