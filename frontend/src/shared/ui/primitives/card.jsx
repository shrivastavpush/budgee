import { cn } from '@/shared/lib/utils'

const Card = ({ className, ...props }) => (
  <div
    data-slot="card"
    className={cn(
      'min-w-0 rounded-card border border-border/60 bg-card text-card-foreground shadow-card',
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
  <h2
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
