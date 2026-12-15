import { useEffect, useMemo, useState } from 'react'
import { haptic } from '@/shared/motion'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { ChartMask } from '@/shared/privacy/PrivacyMask'
import Money from '@/shared/ui/Money'
import ChartEmpty from './ChartEmpty'
import { CHART_HEIGHT } from './chartConfig'

const MARGIN = { top: 10, right: 4, bottom: 24, left: 56 }
const MAX_BAR = 18
const Y_TICKS = 4

// Round the axis maximum up to a "nice" number so ticks read 25K / 50K / 75K...
const niceMax = (max) => {
  if (max <= 0) return 1
  const raw = max / Y_TICKS
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)
  return step * Y_TICKS
}

// Rectangle with only the top corners rounded.
const barPath = (x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`
}

// Responsive SVG bar chart (no chart library). data: [{ label, amount }]
const TrendBars = ({
  data = [],
  color = 'var(--accent)',
  height = CHART_HEIGHT,
}) => {
  const { moneyCompact, hidden } = usePrivacy()
  // Callback ref (state): the chart wrapper only exists once there is data, so
  // the observer must attach whenever the element appears, not just on mount.
  const [wrap, setWrap] = useState(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState(null) // mouse: follows the pointer
  const [pinned, setPinned] = useState(null) // touch and keyboard: stays until dismissed
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!wrap) return
    const ro = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width))
    )
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [wrap])

  // Tapping anywhere else lets go of the selected bar.
  useEffect(() => {
    if (pinned === null || !wrap) return
    const away = (e) => !wrap.contains(e.target) && setPinned(null)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [pinned, wrap])

  // Grow the bars in once after mount (CSS handles reduced motion).
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const layout = useMemo(() => {
    const innerW = Math.max(width - MARGIN.left - MARGIN.right, 0)
    const innerH = height - MARGIN.top - MARGIN.bottom
    const max = niceMax(Math.max(0, ...data.map((d) => d.amount)))
    const slot = data.length ? innerW / data.length : 0
    const barW = Math.min(MAX_BAR, slot * 0.7)
    // Every k-th label, counted from the last bar so the newest date is shown.
    const every = Math.max(1, Math.ceil(64 / (slot || 1)))
    return { innerW, innerH, max, slot, barW, every }
  }, [width, height, data])

  if (hidden) return <ChartMask height={height} />
  if (!data.length) {
    return (
      <ChartEmpty
        height={height}
        hint="Add a few transactions and the trend shows up here."
      >
        Not enough to chart yet
      </ChartEmpty>
    )
  }

  const { innerH, max, slot, barW, every } = layout
  const y = (v) => MARGIN.top + innerH - (v / max) * innerH
  const ticks = Array.from(
    { length: Y_TICKS + 1 },
    (_, i) => (max / Y_TICKS) * i
  )

  const indexAt = (clientX) => {
    const box = wrap.getBoundingClientRect()
    const i = Math.floor((clientX - box.left - MARGIN.left) / slot)
    return i >= 0 && i < data.length ? i : null
  }

  const shown = hover ?? pinned
  const active = shown !== null ? data[shown] : null
  const tipX = shown !== null ? MARGIN.left + slot * (shown + 0.5) : 0

  // Touch and pen select (tap, or slide a finger across the bars) and keep the
  // selection; a mouse just follows the pointer. Each new bar gives a small tick.
  const select = (i) => {
    if (i !== null && i !== pinned) haptic('tick')
    setPinned(i)
  }
  const onKeyDown = (e) => {
    const last = data.length - 1
    const next =
      e.key === 'ArrowRight'
        ? Math.min((pinned ?? -1) + 1, last)
        : e.key === 'ArrowLeft'
          ? Math.max((pinned ?? last + 1) - 1, 0)
          : e.key === 'Escape'
            ? null
            : undefined
    if (next === undefined) return
    e.preventDefault()
    select(next)
  }

  return (
    <>
      <div
        ref={setWrap}
        tabIndex={0}
        className="relative w-full touch-pan-y rounded-control outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        style={{ height }}
        onKeyDown={onKeyDown}
        onPointerMove={(e) =>
          e.pointerType === 'mouse'
            ? setHover(indexAt(e.clientX))
            : e.buttons && select(indexAt(e.clientX))
        }
        onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
        onPointerDown={(e) =>
          e.pointerType === 'mouse'
            ? setHover(indexAt(e.clientX))
            : select(indexAt(e.clientX))
        }
      >
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`Bar chart of ${data.length} days. Use the arrow keys to read each bar.`}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke="var(--outline-variant)"
                  strokeDasharray="2 6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <text
                  x={MARGIN.left - 8}
                  y={y(t)}
                  dy="0.32em"
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--text-subtle)"
                >
                  {moneyCompact(t)}
                </text>
              </g>
            ))}

            {shown !== null && (
              <rect
                x={MARGIN.left + slot * shown}
                y={MARGIN.top}
                width={slot}
                height={innerH}
                rx="14"
                fill="var(--surface-container-high)"
              />
            )}

            {data.map((d, i) => {
              const h = Math.max(
                (d.amount / max) * innerH,
                d.amount > 0 ? 2 : 0
              )
              const x = MARGIN.left + slot * i + (slot - barW) / 2
              return (
                <path
                  key={i}
                  d={barPath(x, MARGIN.top + innerH - h, barW, h, barW / 2)}
                  fill={color}
                  opacity={shown === null || shown === i ? 1 : 0.4}
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'bottom',
                    transform: `scaleY(${ready ? 1 : 0})`,
                    transition: `transform 720ms var(--spring-settle) ${i * 14}ms, opacity 160ms`,
                  }}
                />
              )
            })}

            {data.map((d, i) =>
              (data.length - 1 - i) % every === 0 ? (
                <text
                  key={i}
                  // Keep the newest label inside the chart instead of clipping it.
                  x={
                    i === data.length - 1
                      ? width - MARGIN.right
                      : MARGIN.left + slot * (i + 0.5)
                  }
                  y={height - 6}
                  textAnchor={i === data.length - 1 ? 'end' : 'middle'}
                  fontSize="11"
                  fill="var(--text-subtle)"
                >
                  {d.label}
                </text>
              ) : null
            )}
          </svg>
        )}

        {active && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-[1.1rem] bg-foreground px-3.5 py-2.5 text-background text-xs shadow-float"
            style={{
              left: Math.min(Math.max(tipX, 50), Math.max(width - 50, 50)),
              top: Math.max(y(active.amount) - 56, 0),
            }}
          >
            <p className="opacity-70">{active.label}</p>
            <p className="mt-0.5 font-display text-sm font-bold">
              <Money value={active.amount} plain />
            </p>
          </div>
        )}
      </div>
    </>
  )
}

export default TrendBars
