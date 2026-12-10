// Damped-spring animation for gesture release (swipes, sheets, pull-to-refresh).
// The motion carries the finger's velocity, so a flick travels further than a drag
// and a drag settles with a slight give, like a physical object.

import { motionLevel } from './motion.js'

// One physics step (semi-implicit Euler). Pure, so it is easy to test.
export const stepSpring = ({ x, v }, to, { stiffness, damping, mass }, dt) => {
  const a = (-stiffness * (x - to) - damping * v) / mass
  const nv = v + a * dt
  return { x: x + nv * dt, v: nv }
}

// Named feels, so every gesture in the app settles the same way.
export const SPRINGS = {
  swipe: { stiffness: 420, damping: 34 }, // list rows
  sheetClose: { stiffness: 260, damping: 30 }, // sheet carried away by the finger
  sheetBack: { stiffness: 380, damping: 32 }, // sheet that was not dismissed
  bounce: { stiffness: 380, damping: 22 }, // lifted buttons: a little give
}

// Rubber-band resistance (iOS formula): 0 at rest, creeping toward `limit` the
// further you drag, so the surface always feels like it pushes back.
export const rubberBand = (distance, limit, c = 0.55) =>
  distance <= 0 ? 0 : (1 - 1 / ((distance * c) / limit + 1)) * limit

// Follows the finger 1:1 until `free`, then stiffens toward `free + limit`.
export const resist = (distance, free, limit) => {
  const d = Math.abs(distance)
  return d <= free
    ? distance
    : Math.sign(distance) * (free + rubberBand(d - free, limit, 1))
}

// Lowest damping with no overshoot. `lite` motion uses it: overshoot costs frames.
export const settledDamping = ({ stiffness, damping, mass = 1 }) =>
  Math.max(damping, 2 * Math.sqrt(stiffness * mass))

const LITE_FRAME_MS = 1000 / 30

// Animates a number from `from` to `to`. velocity in px/s. Returns a cancel function.
//   defaults ~ a critically-damped-ish feel with a touch of overshoot
export const animateSpring = ({
  from,
  to,
  velocity = 0,
  stiffness = 320,
  damping = 30,
  mass = 1,
  onUpdate,
  onDone,
}) => {
  const level = motionLevel()
  if (level === 'reduced') {
    onUpdate(to)
    onDone?.()
    return () => {}
  }
  const lite = level === 'lite'
  const params = {
    stiffness,
    damping: lite ? settledDamping({ stiffness, damping, mass }) : damping,
    mass,
  }
  let state = { x: from, v: velocity }
  let last = performance.now()
  let raf = 0

  const tick = (now) => {
    if (lite && now - last < LITE_FRAME_MS - 2) {
      raf = requestAnimationFrame(tick) // 30 fps: render every other frame
      return
    }
    // Sub-step so a long frame cannot make the simulation explode.
    let dt = Math.min((now - last) / 1000, 0.05)
    last = now
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240)
      state = stepSpring(state, to, params, h)
      dt -= h
    }
    if (Math.abs(state.x - to) < 0.4 && Math.abs(state.v) < 8) {
      onUpdate(to)
      onDone?.()
      return
    }
    onUpdate(state.x)
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}
