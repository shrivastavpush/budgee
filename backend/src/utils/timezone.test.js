const { test } = require('node:test')
const assert = require('node:assert/strict')
const { safeTimeZone } = require('./timezone')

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
