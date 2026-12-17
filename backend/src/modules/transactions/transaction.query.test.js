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

test('cursor round-trips into a keyset filter for every sort', () => {
  const row = {
    _id: '65f0000000000000000000aa',
    date: new Date('2026-03-01T00:00:00Z'),
    amountCents: 500,
  }
  const { encodeCursor, cursorFilter } = require('./transaction.query')
  for (const sort of Object.keys(SORTS)) {
    const f = cursorFilter(encodeCursor(row, sort), sort)
    assert.equal(f.$or.length, 2, sort)
  }
  // newest = descending: rows strictly before the cursor row
  const f = cursorFilter(encodeCursor(row, 'newest'), 'newest')
  assert.ok('$lt' in f.$or[0].date)
  assert.ok(
    '$gt' in cursorFilter(encodeCursor(row, 'oldest'), 'oldest').$or[0].date
  )
})

test('a malformed or tampered cursor is rejected', () => {
  const { cursorFilter } = require('./transaction.query')
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  assert.equal(cursorFilter('not-base64-json', 'newest'), null)
  assert.equal(cursorFilter(b64({ v: 'x', id: 'zz' }), 'newest'), null)
  assert.equal(
    cursorFilter(
      b64({ v: { $ne: 1 }, id: '65f0000000000000000000aa' }),
      'highest'
    ),
    null
  )
})
