const { test } = require('node:test')
const assert = require('node:assert/strict')
const { safeTimeZone, monthKey } = require('./timezone')

test('accepts valid IANA zones', () => {
  assert.equal(safeTimeZone('Asia/Kolkata'), 'Asia/Kolkata')
  assert.equal(safeTimeZone('America/New_York'), 'America/New_York')
})

test('falls back to UTC for junk, objects and oversized input', () => {
  assert.equal(safeTimeZone('Not/AZone'), 'UTC')
  assert.equal(safeTimeZone(undefined), 'UTC')
  assert.equal(safeTimeZone({ $ne: 'x' }), 'UTC')
  assert.equal(safeTimeZone(['UTC']), 'UTC')
  assert.equal(safeTimeZone('A'.repeat(200)), 'UTC')
})

test('monthKey follows the calendar month in the given zone', () => {
  // 2026-11-30 20:30 UTC is already 1 Dec in Kolkata (UTC+5:30) but still Nov in UTC / New York.
  const instant = new Date('2026-11-30T20:30:00Z')
  assert.equal(monthKey('UTC', instant), '2026-11')
  assert.equal(monthKey('Asia/Kolkata', instant), '2026-12')
  assert.equal(monthKey('America/New_York', instant), '2026-11')
})
