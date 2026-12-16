import test from 'node:test'
import assert from 'node:assert/strict'
import { pluralize } from './plural.js'

test('pluralize picks singular for 1 and plural otherwise', () => {
  assert.equal(pluralize(1, 'transaction'), '1 transaction')
  assert.equal(pluralize(0, 'transaction'), '0 transactions')
  assert.equal(pluralize(3, 'entry', 'entries'), '3 entries')
})
