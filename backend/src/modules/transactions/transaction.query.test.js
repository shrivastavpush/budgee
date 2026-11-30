const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  escapeRegex,
  SORTS,
  parseTransactionDate,
} = require('./transaction.query')

test('escapeRegex makes search text match literally', () => {
  const text = 'a.b*c+d?(e)[f]{g}|h^i$j\\k'
  const re = new RegExp(escapeRegex(text))
  assert.ok(re.test(text))
  // a raw "." must not match any character once escaped
  assert.equal(new RegExp(escapeRegex('a.c')).test('abc'), false)
})

test('a catastrophic-looking pattern is just literal text', () => {
  assert.equal(
    new RegExp(escapeRegex('(a+)+$')).test('aaaaaaaaaaaaaaaaaaaaaaaa!'),
    false
  )
})

test('every sort has a stable tiebreaker on _id', () => {
  for (const spec of Object.values(SORTS)) assert.ok('_id' in spec)
})

test('parseTransactionDate rejects non string/number input', () => {
  assert.equal(parseTransactionDate(null), null)
  assert.equal(parseTransactionDate(true), null)
  assert.ok(parseTransactionDate('2026-01-01') instanceof Date)
})
