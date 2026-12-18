import test from 'node:test'
import assert from 'node:assert/strict'
import { frequentEntries } from './frequent.js'

const tx = (category, amount, type = 'expense', extra = {}) => ({
  category,
  amount,
  type,
  ...extra,
})

test('returns pairs seen at least twice, most frequent first', () => {
  const items = [
    tx('Tea', 20),
    tx('Lunch', 150),
    tx('Tea', 20),
    tx('Lunch', 150),
    tx('Lunch', 150),
    tx('Cab', 300),
  ]
  assert.deepEqual(frequentEntries(items, 'expense'), [
    { name: 'Lunch', amount: 150 },
    { name: 'Tea', amount: 20 },
  ])
})

test('ignores other type, pending rows, and different amounts', () => {
  const items = [
    tx('Tea', 20),
    tx('Tea', 25),
    tx('Tea', 20, 'expense', { pending: true }),
    tx('Tea', 20, 'income'),
  ]
  assert.deepEqual(frequentEntries(items, 'expense'), [])
})

test('income uses source', () => {
  const items = [
    { source: 'Salary', amount: 5, type: 'income' },
    { source: 'Salary', amount: 5, type: 'income' },
  ]
  assert.deepEqual(frequentEntries(items, 'income'), [
    { name: 'Salary', amount: 5 },
  ])
})
