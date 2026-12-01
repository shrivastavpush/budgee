const { test } = require('node:test')
const assert = require('node:assert/strict')
const { nextOccurrence, toUtcDay } = require('./recurrence')

const d = (iso) => new Date(`${iso}T00:00:00Z`)
const iso = (date) => date.toISOString().slice(0, 10)

test('daily adds one day (also across month and year ends)', () => {
  assert.equal(iso(nextOccurrence(d('2026-11-26'), 'daily')), '2026-11-27')
  assert.equal(iso(nextOccurrence(d('2026-12-31'), 'daily')), '2027-01-01')
  assert.equal(iso(nextOccurrence(d('2028-02-28'), 'daily')), '2028-02-29')
})

test('weekly adds exactly seven days (also across a month end)', () => {
  assert.equal(iso(nextOccurrence(d('2026-11-26'), 'weekly')), '2026-12-03')
})

test('monthly keeps the day and rolls the year', () => {
  assert.equal(iso(nextOccurrence(d('2026-11-15'), 'monthly')), '2026-12-15')
  assert.equal(iso(nextOccurrence(d('2026-12-15'), 'monthly')), '2027-01-15')
})

test('monthly on the 31st clamps to short months, then returns to the 31st', () => {
  let date = d('2026-01-31')
  const seen = []
  for (let i = 0; i < 4; i++) {
    date = nextOccurrence(date, 'monthly', 31)
    seen.push(iso(date))
  }
  assert.deepEqual(seen, [
    '2026-02-28',
    '2026-03-31',
    '2026-04-30',
    '2026-05-31',
  ])
})

test('monthly on the 29th handles leap years', () => {
  assert.equal(
    iso(nextOccurrence(d('2028-01-29'), 'monthly', 29)),
    '2028-02-29'
  )
  assert.equal(
    iso(nextOccurrence(d('2027-01-29'), 'monthly', 29)),
    '2027-02-28'
  )
})

test('yearly on Feb 29 uses Feb 28 in common years and 29 again in leap years', () => {
  const y1 = nextOccurrence(d('2028-02-29'), 'yearly', 29)
  assert.equal(iso(y1), '2029-02-28')
  const y4 = nextOccurrence(
    nextOccurrence(nextOccurrence(y1, 'yearly', 29), 'yearly', 29),
    'yearly',
    29
  )
  assert.equal(iso(y4), '2032-02-29')
})

test('unknown frequency throws instead of looping forever', () => {
  assert.throws(() => nextOccurrence(d('2026-01-01'), 'hourly'))
})

test('toUtcDay drops the time of day', () => {
  assert.equal(
    toUtcDay(new Date('2026-11-30T23:59:59Z')).toISOString(),
    '2026-11-30T00:00:00.000Z'
  )
})
