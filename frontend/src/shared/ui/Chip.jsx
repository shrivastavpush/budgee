import { cn } from '@/shared/lib/utils'

// Small pill button for quick picks (suggestions, date presets).
const Chip = ({ active, className, ...props }) => (
  <button
    type="button"
    className={cn(
      'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
      active
        ? 'border-primary bg-accent-soft text-primary'
        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
      className
    )}
    {...props}
  />
)

export default Chip
