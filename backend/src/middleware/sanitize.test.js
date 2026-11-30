const { test } = require('node:test')
const assert = require('node:assert/strict')
const sanitizeRequest = require('./sanitize')

const run = (req) => {
  let called = false
  sanitizeRequest(req, {}, () => {
    called = true
  })
  assert.ok(called, 'next() must be called')
  return req
}

test('strips $-operators from body, params and query (NoSQL injection)', () => {
  const req = run({
    body: { email: { $ne: null }, password: 'x', nested: { $gt: '' } },
    params: { id: { $where: '1' } },
    query: { page: '1', $or: [] },
  })
  assert.deepEqual(req.body, { email: {}, password: 'x', nested: {} })
  assert.deepEqual(req.params, { id: {} })
  assert.deepEqual(req.query, { page: '1' })
})

test('leaves ordinary values untouched', () => {
  const req = run({
    body: { a: 1, b: 'two', c: [1, 2] },
    params: {},
    query: {},
  })
  assert.deepEqual(req.body, { a: 1, b: 'two', c: [1, 2] })
})
