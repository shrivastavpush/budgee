import mascotUrl from '@/shared/assets/mascot.png'
import { isIconSyncEnabled } from './iconPrefs'

// Draws the app icon in the current theme: a tile in the accent colour on light,
// a dark tile with an accent glow on dark. The result replaces the browser favicon,
// the Apple touch icon (what "Add to Home Screen" copies on iOS) and the manifest
// icons (what Chrome copies when installing). An already-installed app keeps the
// icon it was installed with until it is re-added; that is an OS rule.
// ---- colour helpers (hex in, hex out)
const toRgb = (hex) => {
  const h = hex.replace('#', '')
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h
  const n = parseInt(full.slice(0, 6), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = ([r, g, b]) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const mix = (a, b, t) => {
  const [x, y] = [toRgb(a), toRgb(b)]
  return toHex(x.map((v, i) => v + (y[i] - v) * t))
}

// Any CSS colour (including color-mix results) -> #rrggbb, via the canvas parser.
const normalize = (css, fallback) => {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillStyle = css
  const out = ctx.fillStyle
  if (out.startsWith('#')) return out
  const m = out.match(/\d+(\.\d+)?/g)
  return m ? toHex(m.slice(0, 3).map(Number)) : fallback
}

let mascotPromise
const loadMascot = () => {
  mascotPromise ??= new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = mascotUrl
  })
  return mascotPromise
}

const roundRect = (ctx, size, radius) => {
  ctx.beginPath()
  ctx.roundRect(0, 0, size, size, radius)
  ctx.closePath()
}

// size px square. maskable: full-bleed (the OS applies its own shape).
// bleed: square edge-to-edge (iOS rounds it itself; transparent corners would turn black).
export const renderIcon = (
  mascot,
  { size, accent, dark, maskable = false, bleed = false }
) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const square = maskable || bleed
  const radius = square ? 0 : size * 0.22

  ctx.save()
  roundRect(ctx, size, radius)
  ctx.clip()

  const g = ctx.createLinearGradient(0, 0, size, size)
  if (dark) {
    g.addColorStop(0, mix('#1c2420', accent, 0.1))
    g.addColorStop(1, mix('#070908', accent, 0.06))
  } else {
    g.addColorStop(0, mix(accent, '#ffffff', 0.28))
    g.addColorStop(0.55, accent)
    g.addColorStop(1, mix(accent, '#000000', 0.32))
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  const glow = ctx.createRadialGradient(
    size / 2,
    size * 0.42,
    0,
    size / 2,
    size * 0.42,
    size * 0.62
  )
  glow.addColorStop(0, dark ? `${accent}55` : 'rgba(255,255,255,0.3)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, size, size)

  if (dark && !square) {
    ctx.lineWidth = Math.max(1.5, size * 0.025)
    ctx.strokeStyle = `${accent}99`
    roundRect(ctx, size, radius)
    ctx.stroke()
  }
  ctx.restore()

  // Whole mascot, centred with room around it (a maskable icon keeps to the safe zone).
  const w = size * (maskable ? 0.54 : 0.62)
  ctx.shadowColor = 'rgba(0,0,0,0.28)'
  ctx.shadowBlur = size * 0.04
  ctx.shadowOffsetY = size * 0.02
  ctx.drawImage(mascot, (size - w) / 2, (size - w) / 2 + size * 0.01, w, w)
  return canvas.toDataURL('image/png')
}

// ---- applying it to the document
const originals = {} // first-seen hrefs, to restore when sync is turned off
const link = (selector) => document.querySelector(selector)

const setLinks = ({ favicon, touch }) => {
  document
    .querySelectorAll('link[rel="icon"]')
    .forEach((l, i) => (i === 0 ? (l.href = favicon) : l.remove()))
  const first = link('link[rel="icon"]')
  if (first) {
    first.removeAttribute('sizes')
    first.type = 'image/png'
  }
  const t = link('link[rel="apple-touch-icon"]')
  if (t) t.href = touch
}

let staticManifest // the built manifest, fetched once
const swapManifest = async (icons, themeColor) => {
  const el = link('link[rel="manifest"]')
  if (!el) return // dev server has no manifest
  originals.manifest ??= el.getAttribute('href')
  try {
    staticManifest ??= await (await fetch(originals.manifest)).json()
    const abs = (u) => new URL(u, location.origin).href
    const manifest = {
      ...staticManifest,
      id: abs(staticManifest.id ?? '/'),
      start_url: abs(staticManifest.start_url ?? '/'),
      scope: abs(staticManifest.scope ?? '/'),
      theme_color: themeColor,
      background_color: themeColor,
      icons,
      shortcuts: staticManifest.shortcuts?.map((s) => ({
        ...s,
        url: abs(s.url),
        icons: s.icons?.map((i) => ({ ...i, src: abs(i.src) })),
      })),
      screenshots: staticManifest.screenshots?.map((s) => ({
        ...s,
        src: abs(s.src),
      })),
    }
    const old = el.href
    el.href = URL.createObjectURL(
      new Blob([JSON.stringify(manifest)], {
        type: 'application/manifest+json',
      })
    )
    if (old.startsWith('blob:')) URL.revokeObjectURL(old)
  } catch {
    // Keep the static manifest if anything fails.
  }
}

export const restoreStaticIcons = () => {
  const m = link('link[rel="manifest"]')
  if (m && originals.manifest) m.href = originals.manifest
  if (originals.favicon) {
    const f = link('link[rel="icon"]')
    if (f) f.href = originals.favicon
  }
  const t = link('link[rel="apple-touch-icon"]')
  if (t && originals.touch) t.href = originals.touch
}

// Yield to the browser between the heavy canvas/PNG steps so none of them blocks input.
const idle = () =>
  new Promise((resolve) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(resolve, { timeout: 1000 })
      : setTimeout(resolve, 50)
  )

let timer
export const syncAppIcon = () => {
  clearTimeout(timer)
  // Wait a frame so the new theme's CSS variables are applied.
  timer = setTimeout(() => {
    // Icon rendering is heavy (canvas + PNG encode): never during a theme repaint.
    const run = () => paint()
    if ('requestIdleCallback' in window)
      requestIdleCallback(run, { timeout: 2000 })
    else run()
  }, 700)
}

const paint = async () => {
  const f = link('link[rel="icon"]')
  originals.favicon ??= f?.getAttribute('href')
  originals.touch ??= link('link[rel="apple-touch-icon"]')?.getAttribute('href')
  if (!isIconSyncEnabled()) return restoreStaticIcons()

  try {
    const root = document.documentElement
    const css = getComputedStyle(root)
    const accent = normalize(css.getPropertyValue('--accent').trim(), '#127b55')
    const dark = root.dataset.theme === 'dark'
    const page = normalize(css.getPropertyValue('--page-bg').trim(), '#f5f7f5')
    const mascot = await loadMascot()
    const make = (size, maskable, bleed) =>
      renderIcon(mascot, { size, accent, dark, maskable, bleed })

    setLinks({ favicon: make(64), touch: make(180, false, true) })
    await idle()
    const icons = []
    for (const [size, maskable] of [
      [192, false],
      [512, false],
      [512, true],
    ]) {
      icons.push({
        src: make(size, maskable),
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose: maskable ? 'maskable' : 'any',
      })
      await idle()
    }
    await swapManifest(icons, page)
  } catch {
    // Icons are cosmetic: never break the app over them.
  }
}
