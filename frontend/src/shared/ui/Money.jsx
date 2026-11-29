import { cn } from '@/shared/lib/utils'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { formatINR } from '@/shared/utils/helper'
import RollingNumber from './RollingNumber'

// Renders a rupee amount with the currency sign, whole part and paise sized so
// they line up on one baseline. Respects privacy mode (shows ₹ ****).
// Big figures (default) roll their digits like an odometer and show paise smaller;
// pass `plain` for static, uniformly sized text in lists and tooltips.
const Money = ({ value, className, plain = false }) => {
  const { hidden } = usePrivacy()
  const text = formatINR(value) // e.g. ₹12,34,567.50
  if (!text && !hidden) return null

  return (
    <span
      className={cn('inline-flex items-baseline whitespace-nowrap', className)}
    >
      <span className="rupee mr-[0.12em] text-[0.8em] font-semibold opacity-75">
        ₹
      </span>
      {hidden ? (
        // Asterisks sit high in most fonts; nudge them to the middle of the digits.
        <span className="relative top-[0.2em] tracking-[0.08em]">****</span>
      ) : (
        (() => {
          const [whole, paise] = text.slice(1).split('.')
          return (
            <>
              <span>{plain ? whole : <RollingNumber value={whole} />}</span>
              {paise && (
                <span
                  className={cn(
                    !plain && 'text-[0.62em] font-medium opacity-60'
                  )}
                >
                  {plain ? `.${paise}` : <RollingNumber value={`.${paise}`} />}
                </span>
              )}
            </>
          )
        })()
      )}
    </span>
  )
}

export default Money
