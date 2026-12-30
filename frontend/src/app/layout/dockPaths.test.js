import test from 'node:test'
import assert from 'node:assert/strict'
import { DOCK_PATHS, isDockPath } from './dockPaths.js'

test('dock shows on primary tabs only', () => {
  for (const path of DOCK_PATHS) {
    assert.equal(isDockPath(path), true)
  }
  assert.equal(isDockPath('/settings'), false)
  assert.equal(isDockPath('/categories'), false)
  assert.equal(isDockPath('/groups/abc123'), false)
})

test('simple mode docks Today, History and Settings only', async () => {
  const { SIMPLE_DOCK_PATHS } = await import('./dockPaths.js')
  for (const path of SIMPLE_DOCK_PATHS)
    assert.equal(isDockPath(path, true), true)
  assert.equal(isDockPath('/dashboard', true), false)
  assert.equal(isDockPath('/today', false), false)
})
