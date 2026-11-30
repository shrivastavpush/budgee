const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  toCents,
  fromCents,
  serializeTransaction,
  CURRENCY,
} = require('./money')

test('toCents converts rupees to integer paise without float drift', () => {
  assert.equal(toCents(10.1), 1010)
  assert.equal(toCents('0.07'), 7)
  assert.equal(toCents(19.99), 1999)
  // classic float trap: 1.005 * 100 = 100.49999...
  assert.equal(toCents(1.005), 101)
})

test('toCents rejects non-positive, non-numeric and absurd amounts', () => {
  for (const bad of [0, -5, 'abc', NaN, Infinity, 1e13, null, undefined, '']) {
    assert.equal(toCents(bad), null, `expected null for ${String(bad)}`)
  }
})

test('toCents rejects amounts that round to zero paise', () => {
  assert.equal(toCents(0.001), null)
})

test('fromCents is the inverse and tolerates missing values', () => {
  assert.equal(fromCents(1999), 19.99)
  assert.equal(fromCents(undefined), 0)
  assert.equal(fromCents(null), 0)
})

test('serializeTransaction exposes decimal amount and currency, hides cents', () => {
  const out = serializeTransaction({
    _id: 'x',
    amountCents: 12345,
    source: 'Pay',
  })
  assert.deepEqual(out, {
    _id: 'x',
    source: 'Pay',
    amount: 123.45,
    currency: CURRENCY,
  })
  assert.ok(!('amountCents' in out))
})
