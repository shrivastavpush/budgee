import { cn } from '@/shared/lib/utils'
import { usePrivacy } from './usePrivacy'

// Wraps visuals that leak magnitudes (chart bars, ratio bars): faded and
// hidden from assistive tech while privacy mode is on.
const Private = ({ className, children, ...props }) => {
  const { hidden } = usePrivacy()
  return (
    <div
      aria-hidden={hidden || undefined}
      className={cn(
        hidden && 'pointer-events-none scale-y-75 opacity-15 select-none',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export default Private
