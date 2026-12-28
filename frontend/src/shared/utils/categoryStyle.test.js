import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CATEGORY_COLORS, hueOf } from './categoryStyle.js'

test('hueOf is stable and always lands on a palette hue', () => {
  const hues = CATEGORY_COLORS.map((c) => c.hue).filter((h) => h !== null)
  for (const name of ['Food', 'Rent', 'Groceries', 'Zerodha MF', '', 'खाना']) {
    assert.ok(hues.includes(hueOf(name)), name)
    assert.equal(hueOf(name), hueOf(name))
  }
  assert.equal(hueOf(), hueOf(''))
})
