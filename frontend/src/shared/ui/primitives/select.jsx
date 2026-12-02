import { IconChevronDown } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { fieldClass } from './field'

// Native <select> (best on mobile) styled exactly like Input, with a chevron.
const Select = ({ className, size, children, ...props }) => (
  <div className="relative">
    <select
      data-slot="select"
      className={cn(
        fieldClass(size),
        'cursor-pointer appearance-none pr-10',
        className
      )}
      {...props}
    >
      {children}
    </select>
    <IconChevronDown
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground"
    />
  </div>
)

export { Select }
