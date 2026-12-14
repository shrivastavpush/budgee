import { useEffect, useState } from 'react'
import { IconBackspace } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/motion'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

// Dots + number pad. `onComplete(pin)` resolves true when accepted; on false the
// dots shake and clear. `extra` fills the empty key (e.g. a fingerprint button).
const PinPad = ({ length = 4, onComplete, disabled, extra }) => {
  const [value, setValue] = useState('')
  const [shake, setShake] = useState(false)

  const press = async (digit) => {
    if (disabled || value.length >= length) return
    const next = value + digit
    setValue(next)
    if (next.length < length) return
    const ok = await onComplete(next)
    if (ok === false) {
      setShake(true)
      haptic('error')
      setTimeout(() => {
        setShake(false)
        setValue('')
      }, 380)
    }
  }
  const back = () => !disabled && setValue((v) => v.slice(0, -1))

  // Desktop keyboards.
  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const key =
    'flex size-[4.5rem] cursor-pointer items-center justify-center rounded-full bg-surface-container-high font-display text-3xl font-semibold text-foreground outline-none select-none transition-[background-color,color,transform] duration-150 active:scale-90 active:bg-foreground active:text-background focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-40'

  return (
    <div className="flex flex-col items-center">
      <div
        aria-live="polite"
        aria-label={`${value.length} of ${length} digits entered`}
        className={cn('flex h-5 items-center gap-4', shake && 'pin-shake')}
      >
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={cn(
              'size-4 rounded-full border-2 transition-[background-color,border-color,transform] duration-200 ease-[var(--spring-soft)]',
              i < value.length
                ? 'scale-125 border-primary bg-primary'
                : 'border-outline-variant bg-transparent'
            )}
          />
        ))}
      </div>

      <div className="mt-8 grid grid-cols-3 gap-x-5 gap-y-4">
        {KEYS.map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            data-haptic="tick"
            onClick={() => press(d)}
            className={key}
          >
            {d}
          </button>
        ))}
        <span className="flex size-[4.5rem] items-center justify-center">
          {extra}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => press('0')}
          className={key}
        >
          0
        </button>
        <button
          type="button"
          aria-label="Delete last digit"
          disabled={disabled}
          onClick={back}
          className="flex size-[4.5rem] cursor-pointer items-center justify-center rounded-full text-2xl text-muted-foreground outline-none active:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-40"
        >
          <IconBackspace aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default PinPad
