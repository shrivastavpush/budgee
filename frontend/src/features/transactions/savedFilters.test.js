import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addSaved,
  isSaved,
  labelOf,
  MAX_SAVED,
  parseSaved,
  removeSaved,
  savable,
} from './savedFilters.js'

test('only meaningful, non-date filters are saved', () => {
  assert.equal(savable({}), null)
  assert.equal(
    savable({ from: '2026-03-01', to: '2026-03-31', sort: 'newest' }),
    null
  )
  assert.deepEqual(
    savable({ category: 'Food', from: '2026-03-01', min: '500', q: '' }),
    { category: 'Food', min: '500' }
  )
})

test('adding skips duplicates, goes first and is capped', () => {
  let list = addSaved([], { category: 'Food' }, 'a')
  assert.equal(list.length, 1)
  assert.equal(
    addSaved(list, { category: 'Food', from: '2026-01-01' }, 'b'),
    list
  )
  assert.equal(isSaved(list, { category: 'Food' }), true)
  list = addSaved(list, { q: 'uber' }, 'c')
  assert.equal(list[0].id, 'c')
  for (let i = 0; i < 20; i++) list = addSaved(list, { q: `x${i}` }, `n${i}`)
  assert.equal(list.length, MAX_SAVED)
  assert.deepEqual(removeSaved(list, list[0].id).length, MAX_SAVED - 1)
})

test('labels read naturally and stay short', () => {
  assert.equal(
    labelOf({ category: 'Food', type: 'expense', min: '500' }),
    'Food · Expenses · over ₹500'
  )
  assert.ok(labelOf({ q: 'a'.repeat(80) }).length <= 36)
})

test('stored data that is malformed or tampered with is ignored', () => {
  assert.deepEqual(parseSaved('not json'), [])
  assert.deepEqual(parseSaved('{"a":1}'), [])
  assert.deepEqual(
    parseSaved(JSON.stringify([{ id: 'x', filters: {} }, 5, null])),
    []
  )
  const ok = parseSaved(
    JSON.stringify([{ id: 'x', filters: { category: 'Food', evil: 1 } }])
  )
  assert.deepEqual(ok[0].filters, { category: 'Food' })
})
