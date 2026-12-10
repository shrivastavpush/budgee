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

import { resist, rubberBand, settledDamping } from './spring.js'

test('rubber band: 1:1 feel at the start, never passes the limit', () => {
  assert.equal(rubberBand(0, 100), 0)
  assert.equal(rubberBand(-5, 100), 0)
  assert.ok(rubberBand(10, 100, 1) > 9)
  assert.ok(rubberBand(10_000, 100) < 100)
  assert.ok(rubberBand(200, 100) > rubberBand(100, 100)) // monotonic
})

test('resist: free zone is linear, beyond it pushes back, both directions', () => {
  assert.equal(resist(50, 88, 56), 50)
  assert.equal(resist(-50, 88, 56), -50)
  assert.ok(resist(200, 88, 56) < 200 && resist(200, 88, 56) > 88)
  assert.ok(resist(10_000, 88, 56) < 88 + 56)
  assert.equal(resist(-200, 88, 56), -resist(200, 88, 56))
})

test('settledDamping removes overshoot', () => {
  const lite = { stiffness: 380, damping: 22, mass: 1 }
  assert.ok(run(lite).peak > 100.5)
  assert.ok(run({ ...lite, damping: settledDamping(lite) }).peak <= 100.5)
  assert.equal(settledDamping({ stiffness: 100, damping: 99 }), 99) // never lowers it
})
