import { cn } from '@/shared/lib/utils'
import { usePrivacy } from './usePrivacy'

// Wraps visuals that leak magnitudes (chart bars, ratio bars): blurred and
// hidden from assistive tech while privacy mode is on.
const Private = ({ className, children, ...props }) => {
  const { hidden } = usePrivacy()
  return (
    <div
      aria-hidden={hidden || undefined}
      className={cn(
        'transition-[filter] duration-200',
        hidden && 'pointer-events-none opacity-50 blur-xl select-none',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export default Private
