import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateAlerts, levelOf } from './alerts.js'

const b = (category, spent, limit = 1000) => ({ category, spent, limit })

test('levels', () => {
  assert.equal(levelOf(0, 1000), 0)
  assert.equal(levelOf(799, 1000), 0)
  assert.equal(levelOf(800, 1000), 80)
  assert.equal(levelOf(1000, 1000), 100)
  assert.equal(levelOf(5, 0), 0)
})

test('announces a level once per month', () => {
  const first = evaluateAlerts([b('Food', 850)], {}, '2026-12')
  assert.deepEqual(
    first.alerts.map((a) => [a.category, a.level]),
    [['Food', 80]]
  )
  const again = evaluateAlerts([b('Food', 900)], first.next, '2026-12')
  assert.equal(again.alerts.length, 0)
  const over = evaluateAlerts([b('Food', 1100)], again.next, '2026-12')
  assert.equal(over.alerts[0].level, 100)
})

test('new month starts fresh; deleting a row does not re-announce', () => {
  const dec = evaluateAlerts([b('Food', 1200)], {}, '2026-12')
  assert.equal(
    evaluateAlerts([b('Food', 1200)], dec.next, '2027-01').alerts.length,
    1
  )
  const dropped = evaluateAlerts([b('Food', 100)], dec.next, '2026-12')
  const back = evaluateAlerts([b('Food', 1200)], dropped.next, '2026-12')
  assert.equal(back.alerts.length, 0)
})
