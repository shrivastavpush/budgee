import { useEffect, useMemo, useState } from 'react'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import Private from '@/shared/privacy/Private'
import Money from '@/shared/ui/Money'
import ChartEmpty from './ChartEmpty'
import { CHART_HEIGHT } from './chartConfig'

const MARGIN = { top: 10, right: 4, bottom: 24, left: 56 }
const MAX_BAR = 28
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
  const { moneyCompact } = usePrivacy()
  // Callback ref (state): the chart wrapper only exists once there is data, so
  // the observer must attach whenever the element appears, not just on mount.
  const [wrap, setWrap] = useState(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!wrap) return
    const ro = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width))
    )
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [wrap])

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

  if (!data.length) {
    return <ChartEmpty height={height}>No data to chart yet</ChartEmpty>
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

  const active = hover !== null ? data[hover] : null
  const tipX = hover !== null ? MARGIN.left + slot * (hover + 0.5) : 0

  return (
    <Private>
      <div
        ref={setWrap}
        className="relative w-full touch-pan-y select-none"
        style={{ height }}
        onPointerMove={(e) => setHover(indexAt(e.clientX))}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => setHover(indexAt(e.clientX))}
      >
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`Bar chart of ${data.length} days`}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke="var(--border)"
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

            {hover !== null && (
              <rect
                x={MARGIN.left + slot * hover}
                y={MARGIN.top}
                width={slot}
                height={innerH}
                rx="8"
                fill="var(--surface-muted)"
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
                  d={barPath(x, MARGIN.top + innerH - h, barW, h, 6)}
                  fill={color}
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'bottom',
                    transform: `scaleY(${ready ? 1 : 0})`,
                    transition: `transform 720ms var(--spring-settle) ${i * 14}ms`,
                  }}
                  className="motion-reduce:transition-none"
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
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-2xl border border-border/60 bg-card px-3 py-2 text-xs shadow-float"
            style={{
              left: Math.min(Math.max(tipX, 50), Math.max(width - 50, 50)),
              top: Math.max(y(active.amount) - 56, 0),
            }}
          >
            <p className="text-muted-foreground">{active.label}</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              <Money value={active.amount} plain />
            </p>
          </div>
        )}
      </div>
    </Private>
  )
}

export default TrendBars
