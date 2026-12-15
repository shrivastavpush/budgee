import { cn } from '@/shared/lib/utils'

const Card = ({ className, ...props }) => (
  <div
    data-slot="card"
    className={cn(
      'min-w-0 rounded-card border border-border/50 bg-card text-card-foreground shadow-card',
      className
    )}
    {...props}
  />
)

const CardHeader = ({ className, ...props }) => (
  <div
    data-slot="card-header"
    className={cn(
      // The text block is never shorter than a button, so a header with an action
      // (or without one yet, while loading) is the same height.
      'flex items-start justify-between gap-3 p-6 pb-0 [&>div:first-child]:min-h-11',
      className
    )}
    {...props}
  />
)

const CardTitle = ({ className, ...props }) => (
  <h2
    data-slot="card-title"
    className={cn('type-title', className)}
    {...props}
  />
)

const CardDescription = ({ className, ...props }) => (
  <div
    data-slot="card-description"
    className={cn('mt-1 text-sm leading-5 text-muted-foreground', className)}
    {...props}
  />
)

const CardContent = ({ className, ...props }) => (
  <div data-slot="card-content" className={cn('p-6', className)} {...props} />
)

export { Card, CardHeader, CardTitle, CardDescription, CardContent }
