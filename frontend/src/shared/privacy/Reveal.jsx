import { cn } from '@/shared/lib/utils'

// Shows or hides content without a jump: it grows/shrinks and fades on the app's
// shared easing instead of mounting/unmounting. `axis="x"` collapses sideways
// (badges), the default collapses downwards (blocks).
const Reveal = ({ show, axis = 'y', className, children }) => (
  <div
    aria-hidden={!show || undefined}
    inert={!show || undefined}
    className={cn(
      'grid',
      axis === 'x'
        ? show
          ? 'grid-cols-[1fr]'
          : 'grid-cols-[0fr]'
        : show
          ? 'grid-rows-[1fr]'
          : 'grid-rows-[0fr]',
      show ? 'opacity-100' : 'opacity-0',
      className
    )}
  >
    <div className="min-h-0 min-w-0 overflow-hidden">{children}</div>
  </div>
)

export default Reveal
