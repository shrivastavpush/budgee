import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatINR,
  formatINRCompact,
  formatINRParts,
  formatTransactionDate,
  getInitials,
  prepareOverviewData,
  validateEmail,
} from './helper.js'

test('formatINR uses lakh/crore grouping with 2 decimals', () => {
  assert.equal(formatINR(1234567.5), '₹12,34,567.50')
  assert.equal(formatINR(0), '₹0.00')
})

test('formatINR returns empty string for non-numeric input', () => {
  assert.equal(formatINR(null), '')
  assert.equal(formatINR(''), '')
  assert.equal(formatINR('abc'), '')
})

test('formatINRParts separates currency-free numeric parts and keeps signs', () => {
  assert.deepEqual(formatINRParts(34827), { whole: '34,827', paise: '00' })
  assert.deepEqual(formatINRParts(-1234.5), { whole: '-1,234', paise: '50' })
  assert.equal(formatINRParts('abc'), null)
})

test('formatINRCompact abbreviates K / L / Cr', () => {
  assert.equal(formatINRCompact(2500), '₹2.5K')
  assert.equal(formatINRCompact(150000), '₹1.5L')
  assert.equal(formatINRCompact(25000000), '₹2.5Cr')
  assert.equal(formatINRCompact(-2500), '-₹2.5K')
})

test('formatTransactionDate adds ordinal suffixes (incl. 11th-13th)', () => {
  assert.equal(
    formatTransactionDate('2026-11-21T10:00:00Z', 'recent'),
    '21st Nov 2026'
  )
  assert.equal(
    formatTransactionDate('2026-11-12T10:00:00Z', 'recent'),
    '12th Nov 2026'
  )
  assert.equal(formatTransactionDate('nope'), '')
})

test('getInitials takes up to two words', () => {
  assert.equal(getInitials('demo user'), 'DU')
  assert.equal(getInitials('  Ada  '), 'A')
  assert.equal(getInitials(''), '')
})

test('validateEmail accepts normal addresses and rejects junk', () => {
  assert.equal(validateEmail('a@b.co'), true)
  assert.equal(validateEmail('a@b'), false)
  assert.equal(validateEmail('a b@c.d'), false)
})

test('prepareOverviewData labels daily rows without timezone drift', () => {
  const [row] = prepareOverviewData([{ date: '2026-01-05', amount: 10 }])
  assert.equal(row.month, '5-Jan-2026')
  assert.equal(row.amount, 10)
})
