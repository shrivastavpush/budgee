import test from 'node:test'
import assert from 'node:assert/strict'
import { titleForPath } from './pageTitles.js'

test('page titles remain available on nested group routes', () => {
  assert.equal(titleForPath('/dashboard'), 'Overview')
  assert.equal(titleForPath('/groups'), 'Trips & groups')
  assert.equal(titleForPath('/groups/abc123'), 'Trips & groups')
  assert.equal(titleForPath('/unknown'), undefined)
})
