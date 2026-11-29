import { cva } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
  {
    variants: {
      variant: {
        default: 'bg-muted text-muted-foreground',
        accent: 'bg-accent-soft text-primary',
        income: 'bg-[var(--income-soft)] text-[var(--income-color)]',
        expense: 'bg-[var(--expense-soft)] text-[var(--expense-color)]',
      },
    },
    defaultVariants: { variant: 'default' },
  }
)

const Badge = ({ className, variant, ...props }) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
)

export { Badge }
