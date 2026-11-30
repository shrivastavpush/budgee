const { test } = require('node:test')
const assert = require('node:assert/strict')
const { upsertBody, listQuery } = require('./budget.schemas')

const first = (schema, input) => {
  const r = schema.safeParse(input)
  return r.success ? null : r.error.issues[0].message
}

test('budget body normalises category and converts the limit to paise', () => {
  assert.deepEqual(
    upsertBody.parse({ category: '  Food ', limit: '5000.50' }),
    {
      category: 'Food',
      categoryKey: 'food',
      limitCents: 500050,
    }
  )
})

test('budget body rejects bad categories and limits', () => {
  assert.equal(first(upsertBody, { limit: 5 }), 'Category is required')
  assert.equal(
    first(upsertBody, { category: ' ', limit: 5 }),
    'Category is required'
  )
  assert.equal(
    first(upsertBody, { category: 'x'.repeat(101), limit: 5 }),
    'Category is too long'
  )
  for (const limit of [0, -1, 'abc', null, undefined, { $gt: 0 }]) {
    assert.equal(
      first(upsertBody, { category: 'Food', limit }),
      'Limit must be a number greater than 0',
      String(limit)
    )
  }
  assert.ok(first(upsertBody, { category: { $ne: '' }, limit: 5 }))
})

test('budget list query guards the timezone', () => {
  assert.equal(listQuery.parse({ tz: 'Asia/Kolkata' }).tz, 'Asia/Kolkata')
  assert.equal(listQuery.parse({ tz: 'nope' }).tz, 'UTC')
  assert.equal(listQuery.parse({}).tz, 'UTC')
})
