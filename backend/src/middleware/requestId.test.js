const { test } = require('node:test')
const assert = require('node:assert/strict')
const { requestId } = require('./requestId')

const run = (header) => {
  const headers = {}
  const req = { get: () => header }
  const res = { set: (k, v) => (headers[k] = v) }
  requestId(req, res, () => {})
  return { id: req.id, headers }
}

test('a well-formed client id is kept and echoed', () => {
  const r = run('abc12345-def')
  assert.equal(r.id, 'abc12345-def')
  assert.equal(r.headers['X-Request-Id'], 'abc12345-def')
})

test('a missing or unsafe id is replaced with a fresh one', () => {
  assert.match(run(undefined).id, /^[0-9a-f-]{36}$/)
  const evil = run('x\nSet-Cookie: a=b')
  assert.match(evil.id, /^[0-9a-f-]{36}$/)
})
