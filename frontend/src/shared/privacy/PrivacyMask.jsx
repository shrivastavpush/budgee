import { IconEyeOff } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'

// What stands in for anything that would show a size while privacy mode is on. Every
// magnitude visual (bars, rings, charts, shares) swaps to the same neutral striped
// look, so nothing hints at how big a number is and the layout never moves.

// A bar's fill: full width, striped, identical for every value.
export const MaskedFill = ({ className }) => (
  <div
    aria-hidden="true"
    className={cn('privacy-stripes h-full w-full', className)}
  />
)

// Where a percentage or ratio would be.
export const MASKED_SHARE = '••'

// A whole chart: same height as the real one, striped, with a small label.
export const ChartMask = ({ height, className }) => (
  <div
    role="img"
    aria-label="Chart hidden while amounts are hidden"
    className={cn(
      'privacy-stripes flex flex-col items-center justify-center gap-2 rounded-control text-sm font-medium text-muted-foreground',
      className
    )}
    style={{ height }}
  >
    <IconEyeOff aria-hidden="true" className="text-xl" />
    Amounts hidden
  </div>
)
