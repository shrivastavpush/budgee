import { Slot } from 'radix-ui'
import { cva } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-[0.9375rem] font-semibold tracking-[-0.01em] whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Material 3: filled, tonal, outlined, text. Hover/focus/press come from the
        // state-layer overlay, so no variant needs its own hover colour.
        default:
          'state-layer bg-primary text-primary-foreground shadow-accent active:shadow-none',
        destructive: 'state-layer bg-destructive text-destructive-foreground',
        outline:
          'state-layer border-[1.5px] border-outline-variant bg-transparent text-foreground',
        secondary: 'state-layer bg-surface-container-high text-foreground',
        elevated: 'state-layer bg-card text-primary shadow-card',
        ghost: 'state-layer text-primary',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-12 px-7 py-2',
        sm: 'h-10 px-5 pointer-coarse:h-11',
        lg: 'h-14 px-8 text-base',
        icon: 'size-10 pointer-coarse:size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
)

const Button = ({ className, variant, size, asChild = false, ...props }) => {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      // Feel comes from the global handler (see utils/haptics): buttons tap lightly,
      // destructive ones press harder.
      data-haptic={variant === 'destructive' ? 'medium' : undefined}
      {...props}
    />
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants }
