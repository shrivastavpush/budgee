import { cn } from '@/shared/lib/utils'

// On/off switch. Same look everywhere; the thumb slides on the soft spring.
const Switch = ({ checked, onCheckedChange, onClick, className, ...props }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={(e) => {
      onClick?.(e)
      onCheckedChange(!checked)
    }}
    className={cn(
      'relative h-6 w-11 shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
      checked ? 'bg-primary' : 'bg-border',
      className
    )}
    {...props}
  >
    <span
      aria-hidden="true"
      className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-card transition-transform duration-300 ease-[var(--spring-soft)]"
      style={{ transform: checked ? 'translateX(20px)' : undefined }}
    />
  </button>
)

export { Switch }
