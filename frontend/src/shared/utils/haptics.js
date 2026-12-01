// Tiny haptic feedback helper. Android/Chrome: Vibration API. iOS 18+ (Safari and
// installed PWAs): toggling a hidden `switch` checkbox fires the system tap.
// Silently does nothing anywhere else, and for people who prefer reduced motion.
const PATTERNS = { select: 8, light: 10, medium: 18, success: [10, 40, 14] }

let iosSwitch = null
const iosTap = () => {
  if (!iosSwitch) {
    const label = document.createElement('label')
    label.setAttribute('aria-hidden', 'true')
    label.style.cssText =
      'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
    iosSwitch = document.createElement('input')
    iosSwitch.type = 'checkbox'
    iosSwitch.setAttribute('switch', '')
    label.appendChild(iosSwitch)
    document.body.appendChild(label)
  }
  iosSwitch.parentElement.click()
}

export const haptic = (type = 'select') => {
  if (typeof window === 'undefined') return
  if (!window.matchMedia('(pointer: coarse)').matches) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(PATTERNS[type] ?? PATTERNS.select)
  } else {
    iosTap()
  }
}
