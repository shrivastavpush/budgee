import { storage } from '../utils/safeStorage.js'

// One place that decides how much the app moves.
//
//   full     springs and rubber-band physics at the device's frame rate (60 fps and up)
//   lite     JS-driven motion capped at 30 fps, no overshoot, simpler easing and no
//            blur: easier on the battery and on older phones
//   reduced  no travel at all, only short fades (what Reduce Motion should feel like)
//   system   (the default) follows the OS Reduce Motion switch: reduced or full
//
// CSS reads the result from <html data-motion>; JS reads motionLevel().
const MOTION_PREFS = ['system', 'full', 'lite', 'reduced']

const KEY = 'budgee-motion'

export const resolveMotion = (pref, osReduced) =>
  pref === 'system' ? (osReduced ? 'reduced' : 'full') : pref

const osReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const getMotionPref = () => {
  try {
    const value = storage.get(KEY)
    return MOTION_PREFS.includes(value) ? value : 'system'
  } catch {
    return 'system'
  }
}

export const motionLevel = () => resolveMotion(getMotionPref(), osReduced())
export const prefersReducedMotion = () => motionLevel() === 'reduced'

const listeners = new Set()
const apply = () => {
  document.documentElement.dataset.motion = motionLevel()
  listeners.forEach((fn) => fn())
}

export const setMotionPref = (pref) => {
  try {
    storage.set(KEY, pref)
  } catch {
    /* private mode: the choice lasts until reload */
  }
  apply()
}

export const subscribeMotion = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Call once before the first render so the very first frame already obeys it.
export const installMotion = () => {
  apply()
  window
    .matchMedia('(prefers-reduced-motion: reduce)')
    .addEventListener('change', apply)
  window.addEventListener('storage', (e) => e.key === KEY && apply())
}
