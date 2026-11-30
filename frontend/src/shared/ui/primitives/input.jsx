import { cn } from '@/shared/lib/utils'

const Input = ({ className, type, ...props }) => (
  <input
    type={type}
    data-slot="input"
    className={cn(
      'flex h-11 w-full min-w-0 rounded-xl border border-border bg-muted px-3.5 text-base text-foreground sm:text-sm outline-none transition-[color,box-shadow] placeholder:text-subtle disabled:cursor-not-allowed disabled:opacity-50',
      'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/30',
      'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
      className
    )}
    {...props}
  />
)

export { Input }
