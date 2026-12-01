// Damped-spring animation for gesture release (swipes, sheets, pull-to-refresh).
// The motion carries the finger's velocity, so a flick travels further than a drag
// and a drag settles with a slight give, like a physical object.

// One physics step (semi-implicit Euler). Pure, so it is easy to test.
export const stepSpring = ({ x, v }, to, { stiffness, damping, mass }, dt) => {
  const a = (-stiffness * (x - to) - damping * v) / mass
  const nv = v + a * dt
  return { x: x + nv * dt, v: nv }
}

const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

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
  if (reduced()) {
    onUpdate(to)
    onDone?.()
    return () => {}
  }
  const params = { stiffness, damping, mass }
  let state = { x: from, v: velocity }
  let last = performance.now()
  let raf = 0

  const tick = (now) => {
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
