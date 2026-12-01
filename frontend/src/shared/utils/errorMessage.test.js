import { test } from 'node:test'
import assert from 'node:assert/strict'
import { errorMessage, isNetworkError } from './errorMessage.js'

const http = (status, message) => ({ response: { status, data: { message } } })

test('a 4xx shows the server message, else the fallback', () => {
  assert.equal(
    errorMessage(http(400, 'Amount is required'), 'x'),
    'Amount is required'
  )
  assert.equal(errorMessage(http(404), 'Not found'), 'Not found')
})

test('a 5xx never leaks server text', () => {
  assert.match(errorMessage(http(500, 'stack trace'), 'x'), /our side/)
})

test('429 keeps the limiter message', () => {
  assert.equal(errorMessage(http(429, 'Slow down')), 'Slow down')
  assert.match(errorMessage(http(429)), /Too many requests/)
})

test('timeouts and unreachable servers read differently', () => {
  assert.match(errorMessage({ code: 'ECONNABORTED' }), /timed out/)
  assert.match(errorMessage({ request: {} }), /reach the server/)
  assert.equal(errorMessage(new Error('boom'), 'Fallback'), 'Fallback')
})

test('isNetworkError is true only without a response', () => {
  assert.equal(isNetworkError({ request: {} }), true)
  assert.equal(isNetworkError(http(500)), false)
})
