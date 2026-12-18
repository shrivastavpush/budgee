import test from 'node:test'
import assert from 'node:assert/strict'
import { activeChips, amountLabel, rangeProblem } from './activeFilters.js'

test('amount labels', () => {
  assert.equal(amountLabel({}), null)
  assert.equal(amountLabel({ min: '500' }), 'over ₹500')
  assert.equal(amountLabel({ max: '2000' }), 'under ₹2,000')
  assert.equal(amountLabel({ min: '500', max: '2000' }), '₹500–₹2,000')
})

test('chips list each active filter with the patch that clears it', () => {
  const chips = activeChips(
    { q: 'tea', category: 'Food', groupId: 'g1', min: '10' },
    (id) => (id === 'g1' ? 'Goa' : null)
  )
  assert.deepEqual(
    chips.map((c) => [c.key, c.label]),
    [
      ['q', '“tea”'],
      ['category', 'Food'],
      ['groupId', 'Goa'],
      ['amount', 'over ₹10'],
    ]
  )
  assert.deepEqual(chips[3].clear, { min: '', max: '' })
  assert.deepEqual(activeChips({ sort: 'oldest', from: '2026-01-01' }), [])
})

test('range validation', () => {
  assert.equal(rangeProblem('', ''), null)
  assert.equal(
    rangeProblem('10', '5'),
    "The minimum can't be higher than the maximum"
  )
  assert.equal(rangeProblem('-1', ''), 'Enter the minimum as 0 or more')
  assert.equal(rangeProblem('', 'abc'), 'Enter the maximum as 0 or more')
  assert.equal(rangeProblem('0', '5'), null)
})
