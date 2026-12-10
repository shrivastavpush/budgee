import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  clearDashboardCache,
  getDashboardCache,
  invalidateDashboard,
  isDashboardFresh,
  setDashboardCache,
} from './dashboardCache.js'

beforeEach(() => clearDashboardCache())

test('empty cache is neither present nor fresh', () => {
  assert.equal(getDashboardCache(), null)
  assert.equal(isDashboardFresh(), false)
})

test('a stored snapshot is fresh until invalidated, but still readable', () => {
  setDashboardCache({ totalBalance: 10 })
  assert.equal(isDashboardFresh(), true)
  invalidateDashboard()
  assert.equal(isDashboardFresh(), false)
  assert.deepEqual(getDashboardCache(), { totalBalance: 10 }) // stale-while-revalidate
})

test('clear drops the snapshot entirely (used on logout / user change)', () => {
  setDashboardCache({ a: 1 })
  clearDashboardCache()
  assert.equal(getDashboardCache(), null)
})
