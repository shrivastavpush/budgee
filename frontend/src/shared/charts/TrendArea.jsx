import { useEffect, useId, useMemo, useState } from 'react'
import { haptic } from '@/shared/motion'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { ChartMask } from '@/shared/privacy/PrivacyMask'
import Money from '@/shared/ui/Money'
import ChartEmpty from './ChartEmpty'
import { CHART_HEIGHT } from './chartConfig'

const MARGIN = { top: 14, right: 10, bottom: 24, left: 52 }
const Y_TICKS = 3

const niceStep = (span) => {
  if (span <= 0) return 1 / Y_TICKS
  const raw = span / Y_TICKS
  const pow = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)
}

// The value range the chart shows: from 0 (or lower, for a series that dips below
// it) to a rounded top, in whole steps so the grid lines fall on round numbers.
const domainOf = (values) => {
  const top = Math.max(0, ...values)
  const bottom = Math.min(0, ...values)
  if (bottom === 0)
    return { lo: 0, hi: niceStep(top) * Y_TICKS, step: niceStep(top) }
  const step = niceStep(top - bottom)
  return {
    lo: Math.floor(bottom / step) * step,
    hi: Math.ceil(top / step) * step,
    step,
  }
}

// Smooth line through the points (Catmull-Rom converted to cubic Béziers).
const smooth = (pts, floor) =>
  pts.reduce((d, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`
    const p0 = pts[i - 2] ?? pts[i - 1]
    const p1 = pts[i - 1]
    const p3 = pts[i + 1] ?? p
    // Control points stay above the baseline so dips to zero never dip below it.
    const c1 = {
      x: p1.x + (p.x - p0.x) / 6,
      y: Math.min(p1.y + (p.y - p0.y) / 6, floor),
    }
    const c2 = {
      x: p.x - (p3.x - p1.x) / 6,
      y: Math.min(p.y - (p3.y - p1.y) / 6, floor),
    }
    return `${d} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p.x},${p.y}`
  }, '')

// Responsive SVG area chart with a gradient fill (no chart library).
// data: [{ label, amount }]. Supports mouse, touch and keyboard interactions.
const TrendArea = ({
  data = [],
  color = 'var(--accent)',
  height = CHART_HEIGHT,
}) => {
  const { moneyCompact, hidden } = usePrivacy()
  const gid = useId()
  const [wrap, setWrap] = useState(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState(null)
  const [pinned, setPinned] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!wrap) return
    const ro = new ResizeObserver(([e]) =>
      setWidth(Math.round(e.contentRect.width))
    )
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [wrap])

  useEffect(() => {
    if (pinned === null || !wrap) return
    const away = (e) => !wrap.contains(e.target) && setPinned(null)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [pinned, wrap])

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const L = useMemo(() => {
    const innerW = Math.max(width - MARGIN.left - MARGIN.right, 0)
    const innerH = height - MARGIN.top - MARGIN.bottom
    const { lo, hi, step: tick } = domainOf(data.map((d) => d.amount))
    const range = hi - lo
    const step = data.length > 1 ? innerW / (data.length - 1) : 0
    const pts = data.map((d, i) => ({
      x: MARGIN.left + (data.length > 1 ? step * i : innerW / 2),
      y: MARGIN.top + ((hi - d.amount) / range) * innerH,
    }))
    const every = Math.max(1, Math.ceil(64 / (step || 1)))
    return { innerH, lo, hi, range, tick, step, pts, every }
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

  const { innerH, lo, hi, range, tick, step, pts, every } = L
  const base = MARGIN.top + innerH
  const line = smooth(pts, base)
  const area = `${line} L${pts.at(-1).x},${base} L${pts[0].x},${base} Z`
  const ticks = Array.from(
    { length: Math.round(range / tick) + 1 },
    (_, i) => lo + tick * i
  )
  const y = (v) => MARGIN.top + ((hi - v) / range) * innerH

  const indexAt = (clientX) => {
    const box = wrap.getBoundingClientRect()
    const raw = (clientX - box.left - MARGIN.left) / (step || 1)
    return Math.min(Math.max(Math.round(raw), 0), data.length - 1)
  }
  const shown = hover ?? pinned
  const active = shown !== null ? data[shown] : null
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
            aria-label={`Area chart of ${data.length} days. Use the arrow keys to read each day.`}
          >
            <defs>
              <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.38" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <clipPath id={`${gid}-c`}>
                <rect
                  x="0"
                  y="0"
                  height={height}
                  width={ready ? width : 0}
                  style={{ transition: 'width 1000ms var(--spring-settle)' }}
                />
              </clipPath>
            </defs>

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

            <g clipPath={`url(#${gid}-c)`}>
              <path d={area} fill={`url(#${gid})`} />
              <path
                d={line}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {shown !== null && (
              <g>
                <line
                  x1={pts[shown].x}
                  x2={pts[shown].x}
                  y1={MARGIN.top}
                  y2={base}
                  stroke={color}
                  strokeOpacity="0.35"
                  strokeDasharray="3 4"
                />
                <circle
                  cx={pts[shown].x}
                  cy={pts[shown].y}
                  r="6"
                  fill="var(--surface)"
                  stroke={color}
                  strokeWidth="3"
                />
              </g>
            )}

            {data.map((d, i) =>
              (data.length - 1 - i) % every === 0 ? (
                <text
                  key={i}
                  x={i === data.length - 1 ? width - MARGIN.right : pts[i].x}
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
            className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-tile bg-foreground px-3.5 py-2.5 text-xs text-background shadow-float"
            style={{
              left: Math.min(
                Math.max(pts[shown].x, 50),
                Math.max(width - 50, 50)
              ),
              top: Math.max(pts[shown].y - 64, 0),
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

export default TrendArea
