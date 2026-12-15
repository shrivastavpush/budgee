import { cn } from '@/shared/lib/utils'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { formatINRParts } from '@/shared/utils/helper'
import RollingNumber from './RollingNumber'

// Renders a rupee amount with the currency sign, whole part and paise sized so
// they line up on one baseline. Respects privacy mode (shows ₹ ****).
// Big figures (default) roll their digits like an odometer and show paise smaller;
// pass `plain` for static, uniformly sized text in lists and tooltips. `rollId` names
// the figure so it rolls only when its value changes, not on every visit.
const Money = ({ value, className, plain = false, rollId }) => {
  const { hidden } = usePrivacy()
  const parts = formatINRParts(value)
  if (!parts && !hidden) return null

  return (
    <span
      className={cn(
        'inline-flex items-baseline whitespace-nowrap',
        !plain && 'font-display',
        className
      )}
    >
      <span className="rupee mr-[0.12em] text-[0.8em] font-semibold opacity-75">
        ₹
      </span>
      {hidden ? (
        // Asterisks sit high in most fonts; nudge them to the middle of the digits.
        <>
          <span className="relative top-[0.2em] tracking-[0.08em]">****</span>
          {/* Zero-width stand-in for the paise, so the line box matches the real figure. */}
          {!plain && (
            <span
              aria-hidden="true"
              className="w-0 overflow-hidden text-[0.62em] font-medium"
            >
              .00
            </span>
          )}
        </>
      ) : (
        <>
          <span>
            {plain ? (
              parts.whole
            ) : (
              <RollingNumber
                value={parts.whole}
                id={rollId && `${rollId}:whole`}
              />
            )}
          </span>
          {parts.paise && (
            <span
              className={cn(!plain && 'text-[0.62em] font-medium opacity-60')}
            >
              {plain ? (
                `.${parts.paise}`
              ) : (
                <RollingNumber
                  value={`.${parts.paise}`}
                  id={rollId && `${rollId}:paise`}
                />
              )}
            </span>
          )}
        </>
      )}
    </span>
  )
}

export default Money
