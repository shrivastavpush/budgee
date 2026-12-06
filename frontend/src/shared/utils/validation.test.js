import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amountProblem } from './validation.js'

test('amountProblem explains each way an amount can be wrong', () => {
  assert.equal(amountProblem(''), 'Enter the amount')
  assert.equal(amountProblem(undefined), 'Enter the amount')
  assert.equal(
    amountProblem('abc'),
    'Enter the amount as a number, like 250 or 99.50'
  )
  assert.equal(amountProblem('0'), 'Amount must be more than ₹0')
  assert.equal(amountProblem('-5'), 'Amount must be more than ₹0')
  assert.equal(
    amountProblem('90000000000000000000000'),
    "Amount can't be more than ₹100 crore"
  )
  assert.equal(amountProblem('0.001'), 'Amount must be at least ₹0.01')
  assert.equal(amountProblem('99.5'), null)
  assert.equal(amountProblem('1000', 'limit'), null)
  assert.equal(amountProblem('0', 'limit'), 'Limit must be more than ₹0')
})
