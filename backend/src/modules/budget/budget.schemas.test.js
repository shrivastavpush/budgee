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
    'Category can be up to 100 characters'
  )
  const expected = [
    [0, 'Limit must be more than ₹0'],
    [-1, 'Limit must be more than ₹0'],
    ['abc', 'Enter the limit as a number, like 250 or 99.50'],
    [null, 'Enter the limit'],
    [undefined, 'Enter the limit'],
    [{ $gt: 0 }, 'Enter the limit as a number, like 250 or 99.50'],
  ]
  for (const [limit, message] of expected) {
    assert.equal(
      first(upsertBody, { category: 'Food', limit }),
      message,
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
