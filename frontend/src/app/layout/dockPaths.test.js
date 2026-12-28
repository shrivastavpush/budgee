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
