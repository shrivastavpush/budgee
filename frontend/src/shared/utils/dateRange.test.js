import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dateRangeLabel, monthOf, monthRange, presets } from './dateRange.js'

const NOW = new Date(2026, 11, 15) // 15 Dec 2026

test('month ranges handle short months and year rollover', () => {
  assert.deepEqual(monthRange(2026, 1), {
    from: '2026-02-01',
    to: '2026-02-28',
  })
  assert.deepEqual(monthRange(2028, 1), {
    from: '2028-02-01',
    to: '2028-02-29',
  })
  assert.deepEqual(monthRange(2026, -1), {
    from: '2025-12-01',
    to: '2025-12-31',
  })
})

test('monthOf recognises exactly one full month', () => {
  assert.deepEqual(monthOf({ from: '2026-11-01', to: '2026-11-30' }), {
    y: 2026,
    m: 10,
  })
  assert.equal(monthOf({ from: '2026-11-02', to: '2026-11-30' }), null)
  assert.equal(monthOf({ from: '2026-11-01', to: '2026-12-31' }), null)
  assert.equal(monthOf({}), null)
})

test('presets are relative to today', () => {
  const p = Object.fromEntries(presets(NOW).map((x) => [x.label, x]))
  assert.deepEqual(p['This month'], {
    label: 'This month',
    from: '2026-12-01',
    to: '2026-12-15',
  })
  assert.equal(p['Last month'].from, '2026-11-01')
  assert.equal(p['Last month'].to, '2026-11-30')
  assert.equal(p['Last 30 days'].from, '2026-11-16')
  assert.equal(p['This year'].from, '2026-01-01')
})

test('date range labels distinguish all time, presets, months, and custom ranges', () => {
  assert.equal(dateRangeLabel({}, NOW), 'All time')
  assert.equal(
    dateRangeLabel({ from: '2026-12-01', to: '2026-12-31' }, NOW),
    'Dec 2026'
  )
  assert.equal(
    dateRangeLabel({ from: '2026-12-01', to: '2026-12-15' }, NOW),
    'This month'
  )
  assert.equal(
    dateRangeLabel({ from: '2026-11-16', to: '2026-12-15' }, NOW),
    'Last 30 days'
  )
  assert.equal(
    dateRangeLabel({ from: '2026-11-18', to: '2026-12-15' }, NOW),
    'Custom range'
  )
})
