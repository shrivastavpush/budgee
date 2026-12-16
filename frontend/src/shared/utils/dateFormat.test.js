import test from 'node:test'
import assert from 'node:assert/strict'
import { formatDate } from './dateFormat.js'

test('formatDate styles', () => {
  const d = new Date(2026, 2, 12) // 12 March 2026, local
  assert.equal(formatDate(d, 'short'), '12 Mar')
  assert.equal(formatDate(d, 'full'), '12 Mar 2026')
  assert.equal(formatDate(d, 'month'), 'March 2026')
  assert.equal(formatDate(d, 'monthShort'), 'Mar 2026')
})
