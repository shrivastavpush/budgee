// The vocabulary of touch feedback. Pure data and maths, so it can be tested.
//
//   tick     lightest bump (drag start, keypad, contact)
//   select   a choice changed: tabs, segments, menu items, switches, detents
//   light    pressing a button
//   medium   a weightier action (delete, long-press menu)
//   heavy    the moment a drag commits something irreversible
//   success / warning / error   results
export const PATTERNS = {
  tick: 4,
  select: 8,
  light: 12,
  medium: 22,
  heavy: 34,
  success: [10, 50, 16],
  warning: [18, 40, 18],
  error: [30, 50, 30, 50, 40],
}

// How hard each setting presses. Phone motors differ a lot, so this is user-tunable.
export const LEVELS = { light: 0.7, medium: 1, strong: 1.8 }
export const LEVEL_NAMES = ['off', ...Object.keys(LEVELS)]

const MIN_PULSE_MS = 3 // shorter pulses are dropped by most motors

// Scales pulse lengths only; the gaps between pulses stay as designed.
export const scalePattern = (pattern, factor) =>
  Array.isArray(pattern)
    ? pattern.map((ms, i) =>
        i % 2 === 0 ? Math.max(MIN_PULSE_MS, Math.round(ms * factor)) : ms
      )
    : Math.max(MIN_PULSE_MS, Math.round(pattern * factor))

// iOS has one tap strength; richer feedback is a short run of taps.
export const IOS_TAPS = {
  tick: 0,
  select: 1,
  light: 1,
  medium: 1,
  heavy: 2,
  success: 2,
  warning: 2,
  error: 3,
}
export const IOS_GAP_MS = 80

export const normalizeLevel = (stored) =>
  stored === 'on' || stored == null
    ? 'medium' // older versions stored on/off
    : LEVEL_NAMES.includes(stored)
      ? stored
      : 'medium'
