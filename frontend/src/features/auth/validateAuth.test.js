import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateAuth } from './validateAuth.js'

const ok = { fullName: 'A', email: 'a@b.co', password: 'longenough' }

test('valid input has no problem', () => {
  assert.equal(validateAuth({ signup: true, ...ok }), null)
  assert.equal(validateAuth({ signup: false, ...ok, fullName: '' }), null)
})

test('reports the first invalid field in form order', () => {
  assert.equal(
    validateAuth({ signup: true, ...ok, fullName: ' ', email: '' })[0],
    'fullName'
  )
  assert.equal(
    validateAuth({ signup: false, ...ok, email: 'nope' })[0],
    'email'
  )
  assert.equal(
    validateAuth({ signup: false, ...ok, password: '' })[0],
    'password'
  )
})

test('password length only enforced on sign-up', () => {
  assert.equal(
    validateAuth({ signup: true, ...ok, password: 'short' })[1],
    'Password must be at least 8 characters'
  )
  assert.equal(validateAuth({ signup: false, ...ok, password: 'short' }), null)
})
