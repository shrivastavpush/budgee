const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createMaterializer } = require('./recurring.service')

const d = (iso) => new Date(`${iso}T00:00:00Z`)
const iso = (date) => date.toISOString().slice(0, 10)

// Minimal in-memory stand-ins for the mongoose models. Each method runs
// synchronously, so findOneAndUpdate is atomic like a real compare-and-set.
const makeWorld = (rules) => {
  const state = {
    rules: rules.map((r, i) => ({
      _id: `r${i}`,
      userId: 'u1',
      active: true,
      anchorDay: r.nextRunAt.getUTCDate(),
      ...r,
    })),
    income: [],
    expense: [],
    failNext: false,
  }
  const Recurring = {
    find: (q) => ({
      limit: () => ({
        lean: async () =>
          state.rules
            .filter(
              (r) =>
                r.userId === q.userId &&
                r.active === q.active &&
                r.nextRunAt <= q.nextRunAt.$lte
            )
            .map((r) => ({ ...r })),
      }),
    }),
    findOneAndUpdate: async (f, u) => {
      const r = state.rules.find(
        (x) =>
          x._id === f._id &&
          x.active === f.active &&
          x.nextRunAt.getTime() === f.nextRunAt.getTime()
      )
      if (!r) return null
      const before = { ...r }
      Object.assign(r, u.$set)
      return before
    },
    updateOne: async (f, u) => {
      const r = state.rules.find(
        (x) =>
          x._id === f._id &&
          (f.nextRunAt === undefined ||
            x.nextRunAt.getTime() === f.nextRunAt.getTime()) &&
          (f.active === undefined || x.active === f.active)
      )
      if (r) Object.assign(r, u.$set)
    },
  }
  const model = (list) => ({
    create: async (doc) => {
      if (state.failNext) {
        state.failNext = false
        throw new Error('db down')
      }
      list.push(doc)
    },
  })
  return {
    state,
    Recurring,
    Income: model(state.income),
    Expense: model(state.expense),
  }
}

const rule = (over = {}) => ({
  type: 'expense',
  name: 'Rent',
  icon: '',
  note: 'Monthly rent',
  amountCents: 1800000,
  frequency: 'monthly',
  nextRunAt: d('2026-09-15'),
  endDate: null,
  ...over,
})

test('catch-up creates every missed occurrence and advances nextRunAt', async () => {
  const w = makeWorld([rule()])
  const run = createMaterializer(w)
  const created = await run('u1', d('2026-11-20'))
  assert.equal(created, 3) // Sep 15, Oct 15, Nov 15
  assert.deepEqual(
    w.state.expense.map((e) => iso(e.date)),
    ['2026-09-15', '2026-10-15', '2026-11-15']
  )
  assert.equal(iso(w.state.rules[0].nextRunAt), '2026-12-15')
  assert.equal(w.state.expense[0].category, 'Rent')
  assert.equal(w.state.expense[0].amountCents, 1800000)
  assert.equal(w.state.expense[0].note, 'Monthly rent')
})

test('running again right away creates nothing (idempotent)', async () => {
  const w = makeWorld([rule()])
  const run = createMaterializer(w)
  await run('u1', d('2026-11-20'))
  assert.equal(await run('u1', d('2026-11-20')), 0)
  assert.equal(w.state.expense.length, 3)
})

test('concurrent requests never double-create an occurrence', async () => {
  const w = makeWorld([rule({ nextRunAt: d('2026-11-01') })])
  const run = createMaterializer(w)
  const counts = await Promise.all(
    [1, 2, 3, 4, 5].map(() => run('u1', d('2026-11-20')))
  )
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    1
  )
  assert.equal(w.state.expense.length, 1)
})

test('income rules create income rows with a source', async () => {
  const w = makeWorld([
    rule({
      type: 'income',
      name: 'Salary',
      amountCents: 8500000,
      nextRunAt: d('2026-11-01'),
    }),
  ])
  await createMaterializer(w)('u1', d('2026-11-20'))
  assert.equal(w.state.income[0].source, 'Salary')
  assert.equal(w.state.expense.length, 0)
})

test('paused rules and other users are left alone', async () => {
  const w = makeWorld([
    rule({ active: false }),
    rule({ userId: 'someone-else' }),
  ])
  assert.equal(await createMaterializer(w)('u1', d('2026-11-20')), 0)
})

test('a rule that reaches its end date stops and is deactivated', async () => {
  const w = makeWorld([
    rule({ nextRunAt: d('2026-09-15'), endDate: d('2026-10-20') }),
  ])
  const created = await createMaterializer(w)('u1', d('2026-12-31'))
  assert.equal(created, 2) // Sep 15 and Oct 15; Nov 15 is past the end date
  assert.equal(w.state.rules[0].active, false)
})

test('a failed insert gives the occurrence back so it is retried', async () => {
  const w = makeWorld([rule({ nextRunAt: d('2026-11-01') })])
  const run = createMaterializer(w)
  w.state.failNext = true
  await assert.rejects(run('u1', d('2026-11-20')), /db down/)
  assert.equal(iso(w.state.rules[0].nextRunAt), '2026-11-01') // claim rolled back
  assert.equal(await run('u1', d('2026-11-20')), 1) // retried successfully
})

test('daily rules catch up day by day', async () => {
  const w = makeWorld([
    rule({ frequency: 'daily', nextRunAt: d('2026-11-28') }),
  ])
  const created = await createMaterializer(w)('u1', d('2026-12-01'))
  assert.equal(created, 4) // 28, 29, 30 Nov and 1 Dec
})

test('weekly rules catch up week by week', async () => {
  const w = makeWorld([
    rule({ frequency: 'weekly', nextRunAt: d('2026-11-02') }),
  ])
  const created = await createMaterializer(w)('u1', d('2026-11-30'))
  assert.equal(created, 5) // 2, 9, 16, 23, 30
})
