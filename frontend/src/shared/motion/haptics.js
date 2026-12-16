import { toast } from 'sonner'
import {
  IOS_GAP_MS,
  IOS_TAPS,
  LEVELS,
  PATTERNS,
  normalizeLevel,
  scalePattern,
} from './hapticPatterns.js'
import { storage } from '../utils/safeStorage.js'

// Haptic feedback. Android/Chrome: Vibration API, scaled by the user's strength.
// iOS 18+ (Safari and installed PWAs): toggling a hidden `switch` checkbox fires the
// system tap; richer events are short runs of taps. Does nothing on other devices.
// Independent of Reduce Motion: that is about movement, this is about touch.
const KEY = 'budgee-haptics'
const MIN_GAP_MS = 40 // collapses double triggers (e.g. button + its handler)

export const getHapticLevel = () => {
  try {
    return normalizeLevel(storage.get(KEY))
  } catch {
    return 'medium'
  }
}
export const setHapticLevel = (level) => {
  try {
    storage.set(KEY, level)
  } catch {
    /* private mode */
  }
}

// 'vibrate' (Android), 'ios' (one tap strength) or 'none'.
let support
export const hapticSupport = () => {
  if (support) return support
  if (typeof window === 'undefined') return 'none'
  const coarse = window.matchMedia('(pointer: coarse)').matches
  if (!coarse) return (support = 'none')
  if (typeof navigator.vibrate === 'function') return (support = 'vibrate')
  const apple =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return (support = apple ? 'ios' : 'none')
}

let iosLabel = null
const iosTap = () => {
  if (!iosLabel) {
    iosLabel = document.createElement('label')
    iosLabel.setAttribute('aria-hidden', 'true')
    iosLabel.style.cssText =
      'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.setAttribute('switch', '')
    iosLabel.appendChild(box)
    document.body.appendChild(iosLabel)
  }
  iosLabel.click()
}

// Results always play, even right after the tap that caused them.
const OUTCOMES = new Set(['success', 'warning', 'error', 'medium', 'heavy'])

let last = 0
export const haptic = (type = 'select') => {
  const level = getHapticLevel()
  if (level === 'off') return
  const kind = hapticSupport()
  if (kind === 'none') return
  const now = performance.now()
  if (now - last < MIN_GAP_MS && !OUTCOMES.has(type)) return
  last = now
  if (kind === 'vibrate') {
    // Chrome blocks (and logs) vibration until the user has touched the page.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive)
      return
    navigator.vibrate(
      scalePattern(PATTERNS[type] ?? PATTERNS.select, LEVELS[level])
    )
    return
  }
  const taps = IOS_TAPS[type] ?? 1
  for (let i = 0; i < taps; i++) {
    if (i === 0) iosTap()
    else setTimeout(iosTap, i * IOS_GAP_MS)
  }
}

// Controls get their feedback without per-component wiring:
//   data-haptic="<type>" on an element (or ancestor) picks the feel, "none" mutes it,
//   data-no-haptic mutes it (the element plays its own),
//   choices (tabs, radios, switches, menu items, checkboxes) -> select,
//   any other button -> light.
const SELECTABLE =
  '[role="tab"],[role="radio"],[role="switch"],[role="menuitem"],[role="menuitemradio"],[role="checkbox"],[role="option"],input[type="checkbox"],input[type="radio"]'

const hapticFor = (target) => {
  const explicit = target.closest('[data-haptic]')
  if (explicit) {
    const type = explicit.dataset.haptic
    return type === 'none' ? null : type
  }
  if (target.closest('[data-no-haptic]')) return null
  if (target.closest(SELECTABLE)) return 'select'
  if (target.closest('button,[role="button"]')) return 'light'
  return null
}

let installed = false
export const installHaptics = () => {
  if (installed || typeof window === 'undefined') return
  installed = true
  document.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element)) return
      const type = hapticFor(e.target)
      if (type) haptic(type)
    },
    true
  )
  // Toasts are the app's result feedback, so they carry the matching feel.
  const wrap = (name, type) => {
    const original = toast[name]
    toast[name] = (...args) => {
      haptic(type)
      return original(...args)
    }
  }
  wrap('success', 'success')
  wrap('error', 'error')
  wrap('warning', 'warning')
}
