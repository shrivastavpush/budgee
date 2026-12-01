import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stepSpring } from './spring.js'

const run = (params, { from = 0, to = 100, v = 0, seconds = 3 } = {}) => {
  let s = { x: from, v }
  let peak = from
  for (let t = 0; t < seconds; t += 1 / 240) {
    s = stepSpring(s, to, params, 1 / 240)
    peak = Math.max(peak, s.x)
  }
  return { ...s, peak }
}

test('settles on the target', () => {
  const r = run({ stiffness: 320, damping: 30, mass: 1 })
  assert.ok(Math.abs(r.x - 100) < 0.5)
  assert.ok(Math.abs(r.v) < 1)
})

test('low damping overshoots, high damping does not', () => {
  assert.ok(run({ stiffness: 320, damping: 10, mass: 1 }).peak > 105)
  assert.ok(run({ stiffness: 320, damping: 60, mass: 1 }).peak <= 100.5)
})

test('release velocity carries the motion further', () => {
  const slow = run(
    { stiffness: 200, damping: 40, mass: 1 },
    { to: 0, from: 50, v: 0, seconds: 0.1 }
  )
  const flick = run(
    { stiffness: 200, damping: 40, mass: 1 },
    { to: 0, from: 50, v: -2000, seconds: 0.1 }
  )
  assert.ok(flick.x < slow.x)
})
