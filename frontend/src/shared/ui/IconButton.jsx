import { cn } from '@/shared/lib/utils'

const SIZES = {
  // Row actions (edit / delete beside a list item)
  md: { box: 'p-2 pointer-coarse:p-3', icon: 17 },
  sm: { box: 'p-1.5 pointer-coarse:p-2.5', icon: 16 },
  // Round, fixed-size (steppers, close-style controls)
  round: { box: 'size-9 rounded-full pointer-coarse:size-11', icon: 18 },
}

// The one icon-only button. `label` is required (it is the accessible name).
//   tone="danger" turns red on hover (delete).
const IconButton = ({
  icon: Icon,
  label,
  tone = 'default',
  size = 'md',
  className,
  ...props
}) => {
  const s = SIZES[size]
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40',
        size !== 'round' && 'rounded-control',
        tone === 'danger' &&
          'hover:bg-[var(--expense-soft)] hover:text-[var(--expense-color)]',
        s.box,
        className
      )}
      {...props}
    >
      <Icon aria-hidden="true" size={s.icon} />
    </button>
  )
}

export default IconButton
