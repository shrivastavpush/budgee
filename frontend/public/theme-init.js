// Apply saved theme before first paint to avoid a light flash.
try {
  var m = localStorage.getItem('budgee-theme-mode') || 'system'
  var r = document.documentElement
  r.dataset.theme =
    m === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : m
  r.dataset.accent = localStorage.getItem('budgee-theme-accent') || 'emerald'
  r.dataset.darkStyle =
    localStorage.getItem('budgee-theme-dark-style') || 'soft'
} catch {
  // Storage unavailable: fall back to the CSS defaults.
}
