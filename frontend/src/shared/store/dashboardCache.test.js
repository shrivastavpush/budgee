import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { clearListCache, getListCache, setListCache } from './dashboardCache.js'

beforeEach(() => clearListCache())

test('empty cache has no snapshot', () => {
  assert.equal(getListCache('all'), null)
})

test('a stored snapshot is readable until cleared (logout / user change)', () => {
  setListCache('all', { items: [1] })
  assert.deepEqual(getListCache('all'), { items: [1] })
  clearListCache()
  assert.equal(getListCache('all'), null)
})
