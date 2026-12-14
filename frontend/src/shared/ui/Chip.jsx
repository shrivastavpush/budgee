import { cn } from '@/shared/lib/utils'
import { IconCheck } from '@/shared/utils/icons'

// Material filter chip: a check slides in when selected. Used for quick picks
// (suggestions, date presets).
const Chip = ({ active, className, children, ...props }) => (
  <button
    type="button"
    aria-pressed={active}
    className={cn(
      'state-layer inline-flex cursor-pointer items-center rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
      active
        ? 'border-transparent bg-foreground text-background'
        : 'border-outline-variant text-foreground/80 hover:text-foreground',
      className
    )}
    {...props}
  >
    <span
      aria-hidden="true"
      className={cn(
        'flex items-center overflow-hidden transition-[width,margin] duration-200 ease-[var(--ease-out)]',
        active ? 'mr-1 w-3.5' : 'mr-0 w-0'
      )}
    >
      <IconCheck className="shrink-0 text-sm" />
    </span>
    {children}
  </button>
)

export default Chip
