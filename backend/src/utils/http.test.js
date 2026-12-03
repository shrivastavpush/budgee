const { test } = require('node:test')
const assert = require('node:assert/strict')
const { errorBody, codeFor } = require('./http')

test('every status maps to a stable code', () => {
  assert.equal(codeFor(404), 'NOT_FOUND')
  assert.equal(codeFor(409), 'CONFLICT')
  assert.equal(codeFor(503), 'SERVICE_UNAVAILABLE')
})

test('error bodies always carry message and code; field errors are optional', () => {
  assert.deepEqual(errorBody(401, 'Unauthorized'), {
    message: 'Unauthorized',
    code: 'UNAUTHORIZED',
  })
  const errors = [{ path: 'amount', message: 'Required' }]
  assert.deepEqual(
    errorBody(400, 'Required', { code: 'VALIDATION_ERROR', errors }),
    { message: 'Required', code: 'VALIDATION_ERROR', errors }
  )
})
