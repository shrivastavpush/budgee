import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { resetRolling, rollSettled, rollStart } from './rolling.js'

beforeEach(resetRolling)

test('the first time a tracked figure appears it counts up from zero', () => {
  assert.equal(rollStart('balance', '1,72,091'), '0,00,000')
})

test('coming back to a screen starts at the last shown value: no replay', () => {
  rollSettled('balance', '1,72,091')
  assert.equal(rollStart('balance', '1,72,091'), '1,72,091')
})

test('a changed value starts from the old one, so only the change rolls', () => {
  rollSettled('balance', '1,72,091')
  assert.equal(rollStart('balance', '1,80,000'), '1,72,091')
})

test('an untracked figure starts at its value', () => {
  assert.equal(rollStart(undefined, '500'), '500')
})
