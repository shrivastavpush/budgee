import { haptic } from './haptics'
import { motionLevel } from './motion'

const COLORS = [
  '#62c893',
  '#ffb3a6',
  '#ffd166',
  '#7aa7ff',
  '#c4a1ff',
  '#ffffff',
]

// A short confetti burst from a point (default: lower middle of the screen), with a
// success haptic. Plain DOM + Web Animations, no canvas or library. Skipped for the
// Minimal and 30 fps motion settings.
export const celebrate = ({ x, y, count = 36 } = {}) => {
  haptic('success')
  if (motionLevel() !== 'full') return
  const ox = x ?? window.innerWidth / 2
  const oy = y ?? window.innerHeight * 0.7
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText =
    'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:300'
  document.body.append(layer)

  let done = 0
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i')
    const size = 6 + Math.random() * 6
    p.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;width:${size}px;height:${size * (Math.random() > 0.5 ? 1 : 0.5)}px;border-radius:${Math.random() > 0.5 ? '50%' : '2px'};background:${COLORS[i % COLORS.length]}`
    layer.append(p)

    // Projectile: initial speed up and sideways, constant gravity, sampled into frames.
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6
    const speed = 260 + Math.random() * 380
    const vx = Math.cos(angle) * speed
    const vy = Math.sin(angle) * speed
    const g = 900
    const life = 1.1 + Math.random() * 0.5
    const spin = (Math.random() - 0.5) * 900
    const frames = Array.from({ length: 16 }, (_, k) => {
      const t = (k / 15) * life
      return {
        transform: `translate(${vx * t}px, ${vy * t + 0.5 * g * t * t}px) rotate(${spin * t}deg)`,
        opacity: k > 11 ? 1 - (k - 11) / 4 : 1,
      }
    })
    p.animate(frames, {
      duration: life * 1000,
      easing: 'linear',
      fill: 'forwards',
    }).onfinish = () => {
      if (++done === count) layer.remove()
    }
  }
}
