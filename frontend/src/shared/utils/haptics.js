import toast from 'react-hot-toast'

// Haptic feedback. Android/Chrome: Vibration API. iOS 18+ (Safari and installed
// PWAs): toggling a hidden `switch` checkbox fires the system tap. Does nothing on
// other devices, on non-touch screens, or for people who prefer reduced motion.
//
//   tick     the lightest bump (drag start, hover-like contact)
//   select   changing a selection: tabs, segments, menu items, switches
//   light    pressing a primary button
//   medium   a destructive or weightier action
//   success  something was saved
//   warning  heads-up (validation)
//   error    something failed
const PATTERNS = {
  tick: 4,
  select: 8,
  light: 12,
  medium: 22,
  success: [10, 50, 16],
  warning: [18, 40, 18],
  error: [30, 50, 30, 50, 40],
}

const KEY = 'budgee-haptics'
const MIN_GAP_MS = 40 // collapses double triggers (e.g. button + its handler)

export const isHapticsEnabled = () => localStorage.getItem(KEY) !== 'off'
export const setHapticsEnabled = (on) =>
  localStorage.setItem(KEY, on ? 'on' : 'off')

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
const OUTCOMES = new Set(['success', 'warning', 'error', 'medium'])

let last = 0
export const haptic = (type = 'select') => {
  if (typeof window === 'undefined' || !isHapticsEnabled()) return
  if (!window.matchMedia('(pointer: coarse)').matches) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const now = performance.now()
  if (now - last < MIN_GAP_MS && !OUTCOMES.has(type)) return
  last = now
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(PATTERNS[type] ?? PATTERNS.select)
  } else if (type !== 'tick') {
    iosTap() // iOS has a single tap strength
  }
}

// Selection-style controls get a tick wherever they are, without per-component wiring.
const SELECTABLE =
  '[role="tab"],[role="radio"],[role="switch"],[role="menuitem"],[role="menuitemradio"],input[type="checkbox"],input[type="radio"]'

let installed = false
export const installHaptics = () => {
  if (installed || typeof window === 'undefined') return
  installed = true
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element && e.target.closest(SELECTABLE)
      if (el && !el.closest('[data-no-haptic]')) haptic('select')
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
}
