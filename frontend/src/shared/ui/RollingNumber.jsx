import { useEffect, useState } from 'react'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

// Odometer-style number: every digit is a 0-9 reel that scrolls on its own.
// Takes an already-formatted string (e.g. "₹1,23,456.00"); non-digits stay static.
const RollingNumber = ({ value }) => {
  const text = String(value ?? '')
  const [ready, setReady] = useState(false)

  // Mount with every reel at 0, then roll to the real value.
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const chars = [...text]
  return (
    <span className="inline-flex whitespace-pre">
      <span className="sr-only">{text}</span>
      {chars.map((ch, i) => {
        // Key from the right so existing digits keep their reel when length changes.
        const key = chars.length - i
        if (!/\d/.test(ch)) {
          return (
            // Same 1em box as a reel so punctuation shares the digits' baseline
            // (no overflow clip: commas descend below it).
            <span
              key={key}
              aria-hidden="true"
              className="inline-block h-[1em] leading-none"
            >
              {ch}
            </span>
          )
        }
        return (
          <span
            key={key}
            aria-hidden="true"
            className="relative inline-block h-[1em] overflow-hidden leading-none"
          >
            {/* Invisible copy of the final digit sizes the box to its natural width. */}
            <span className="invisible">{ch}</span>
            <span
              className="absolute top-0 left-0 flex flex-col transition-transform duration-700 ease-out motion-reduce:transition-none"
              style={{
                transform: `translateY(-${ready ? Number(ch) : 0}em)`,
              }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="h-[1em] leading-none">
                  {d}
                </span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

export default RollingNumber
