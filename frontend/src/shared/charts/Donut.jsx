import { useEffect, useState } from 'react'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { categoryColor } from './categoryColor'

const R = 46
const C = 2 * Math.PI * R
const SW = 13 // ring thickness (round caps add to the slice, so lengths shrink to match)
const GAP = 3 // breathing room between slices, in ring units

// Ring chart without a library. data: [{ name, amount }]; `children` is drawn in the hole.
const Donut = ({
  data,
  activeIndex = null,
  onActive,
  size = 176,
  children,
}) => {
  const { hidden } = usePrivacy()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const total = data.reduce((t, d) => t + d.amount, 0)
  // Each slice starts where the previous one ended (running sum of the fractions).
  const slices = data.map((d, i) => {
    const before = data.slice(0, i).reduce((t, x) => t + x.amount, 0)
    const frac = total ? d.amount / total : 0
    const start = (total ? before / total : 0) * C
    return {
      ...d,
      i,
      len: Math.max(frac * C - GAP - SW, 0.01),
      offset: -(start + GAP / 2 + SW / 2),
    }
  })

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <>
        <svg
          viewBox="0 0 120 120"
          width={size}
          height={size}
          role="img"
          aria-label={`Spending split across ${data.length} categories`}
          className="-rotate-90"
        >
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            stroke={
              hidden
                ? 'var(--outline-variant)'
                : 'var(--surface-container-high)'
            }
            strokeDasharray={hidden ? '3 7' : undefined}
            strokeWidth={SW}
          />
          {!hidden &&
            slices.map((s) => (
              <circle
                key={s.name}
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke={s.color ?? categoryColor(s.i, s.other)}
                strokeWidth={activeIndex === s.i ? SW + 3 : SW}
                strokeLinecap="round"
                strokeDasharray={`${ready ? s.len : 0} ${C}`}
                strokeDashoffset={s.offset}
                opacity={activeIndex === null || activeIndex === s.i ? 1 : 0.35}
                onPointerEnter={() => onActive?.(s.i)}
                onPointerLeave={() => onActive?.(null)}
                style={{
                  transition:
                    'stroke-dasharray 900ms var(--spring-settle), stroke-width 220ms var(--spring-soft), opacity 160ms',
                  cursor: 'pointer',
                }}
              />
            ))}
        </svg>
      </>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  )
}

export default Donut
