// Apply saved theme before first paint to avoid a light flash.
try {
  var m = localStorage.getItem('budgee-theme-mode') || 'system'
  var r = document.documentElement
  var theme =
    m === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : m
  r.dataset.theme = theme
  r.dataset.accent = localStorage.getItem('budgee-theme-accent') || 'emerald'
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#000000' : '#f6f7fb')
} catch {
  // Storage unavailable: fall back to the CSS defaults.
}
