import { cn } from '@/shared/lib/utils'
import { IconCheck } from '@/shared/utils/icons'

// Material 3 switch: outlined track with a small thumb when off; filled track with a
// larger thumb and a check when on. The thumb grows while pressed.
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
      'group relative box-border h-8 w-[3.25rem] shrink-0 cursor-pointer rounded-full border-2 outline-none transition-colors duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/40',
      checked
        ? 'border-primary bg-primary'
        : 'border-surface-container-highest bg-surface-container-highest',
      className
    )}
    {...props}
  >
    <span
      aria-hidden="true"
      className={cn(
        'absolute top-[0.1875rem] left-[0.1875rem] flex size-6 items-center justify-center rounded-full text-sm shadow-card transition-[translate,scale,background-color] duration-300 ease-[var(--spring-soft)]',
        checked
          ? 'translate-x-5 scale-100 bg-white text-primary group-active:scale-[1.15]'
          : 'translate-x-0 scale-100 bg-white text-transparent group-active:scale-[1.15]'
      )}
    >
      <IconCheck />
    </span>
  </button>
)

export { Switch }
