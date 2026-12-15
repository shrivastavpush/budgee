import { cn } from '@/shared/lib/utils'

const Skeleton = ({ className, ...props }) => (
  <div
    data-slot="skeleton"
    aria-hidden="true"
    className={cn(
      'animate-pulse rounded-control bg-surface-container-high',
      className
    )}
    {...props}
  />
)

export { Skeleton }
