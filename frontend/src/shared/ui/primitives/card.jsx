import { cn } from '@/shared/lib/utils'

const Card = ({ className, ...props }) => (
  <div
    data-slot="card"
    className={cn(
      'min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_4px_16px_rgb(0_0_0/0.03)]',
      className
    )}
    {...props}
  />
)

const CardHeader = ({ className, ...props }) => (
  <div
    data-slot="card-header"
    className={cn('flex items-start justify-between gap-3 p-5 pb-0', className)}
    {...props}
  />
)

const CardTitle = ({ className, ...props }) => (
  <h3
    data-slot="card-title"
    className={cn('text-sm font-semibold tracking-tight', className)}
    {...props}
  />
)

const CardDescription = ({ className, ...props }) => (
  <p
    data-slot="card-description"
    className={cn('mt-0.5 text-xs text-muted-foreground', className)}
    {...props}
  />
)

const CardContent = ({ className, ...props }) => (
  <div data-slot="card-content" className={cn('p-5', className)} {...props} />
)

export { Card, CardHeader, CardTitle, CardDescription, CardContent }
