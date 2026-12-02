import { useEffect, useState } from 'react'
import { rollSettled, rollStart } from '@/shared/utils/rolling'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

// Odometer-style number: every digit is a 0-9 reel that scrolls on its own.
// Takes an already-formatted string (e.g. "1,23,456"); non-digits stay static.
// It only rolls when the figure changes (see utils/rolling): `id` names the figure
// so a screen revisited with the same value shows it at rest instead of replaying.
const RollingNumber = ({ value, id }) => {
  const text = String(value ?? '')
  const [shown, setShown] = useState(() => rollStart(id, text))

  // Move the reels to the real value (from where they last were).
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setShown(text)
      rollSettled(id, text)
    })
    return () => cancelAnimationFrame(frame)
  }, [id, text])

  const chars = [...shown]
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
                transform: `translateY(-${Number(ch)}em)`,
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
