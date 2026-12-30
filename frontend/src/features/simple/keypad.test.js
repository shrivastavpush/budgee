import test from 'node:test'
import assert from 'node:assert/strict'
import { pressKey } from './keypad.js'

const type = (...keys) => keys.reduce((s, k) => pressKey(s, k), '')

test('digits build the amount; back removes the last one', () => {
  assert.equal(type('1', '2', '5'), '125')
  assert.equal(type('1', '2', 'back'), '1')
  assert.equal(type('back'), '')
})

test('a leading zero is replaced, and "." starts with 0', () => {
  assert.equal(type('0', '5'), '5')
  assert.equal(type('.', '5'), '0.5')
  assert.equal(type('0', '0'), '0')
})

test('one decimal point and at most two decimals', () => {
  assert.equal(type('1', '.', '.', '5'), '1.5')
  assert.equal(type('1', '.', '2', '5', '9'), '1.25')
})

test('the length is capped and unknown keys are ignored', () => {
  assert.equal(type(...'1234567890').length, 9)
  assert.equal(type('1', 'x'), '1')
})
