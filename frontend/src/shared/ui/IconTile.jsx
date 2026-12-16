import { cn } from '@/shared/lib/utils'

const SIZES = {
  md: 'size-10 text-xl',
  lg: 'size-12 text-xl',
  xl: 'size-12 text-2xl',
}

// The soft accent badge behind an icon (dialog headers, hints, empty prompts).
// shape: 'round' | 'card' (rounded square, like a trip's tile).
const IconTile = ({ icon: Icon, size = 'md', shape = 'round', className }) => (
  <span
    aria-hidden="true"
    className={cn(
      'flex shrink-0 items-center justify-center bg-accent-soft text-primary',
      shape === 'card' ? 'rounded-card' : 'rounded-full',
      SIZES[size],
      className
    )}
  >
    <Icon />
  </span>
)

export default IconTile
