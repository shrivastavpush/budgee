// Public surface of the motion module: haptics, spring physics and the motion setting.
export {
  getHapticLevel,
  haptic,
  hapticSupport,
  installHaptics,
  setHapticLevel,
} from './haptics'
export { installMotion, motionLevel, prefersReducedMotion } from './motion'
export { celebrate } from './celebrate'
export { SPRINGS, animateSpring, resist, rubberBand } from './spring'
export { useMotionPref } from './useMotionPref'
