import { cn } from '@/shared/lib/utils'
import { emojiFor } from '@/shared/utils/emoji'
import { categoryTint } from '@/shared/utils/categoryStyle'

const SIZES = {
  sm: 'size-8 rounded-control text-base',
  md: 'size-10 rounded-control text-xl',
  lg: 'size-14 rounded-card text-3xl',
}

// A trip's or group's emoji on a tile in its colour. The emoji is the one picked, else
// one derived from the name ("Goa trip" -> a beach), else a suitcase / people.
const GroupIcon = ({ group, size = 'md', className }) => {
  const emoji =
    group.icon || emojiFor(group.name) || (group.kind === 'trip' ? '🧳' : '👥')
  const tint = categoryTint(group.color)
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center bg-muted leading-none',
        SIZES[size],
        className
      )}
      style={{
        ...(tint && {
          background: `color-mix(in srgb, ${tint} 22%, var(--surface))`,
        }),
        // Same name on the card and the detail header: the tile morphs between pages.
        viewTransitionName: group.id ? `group-${group.id}` : undefined,
      }}
    >
      {emoji}
    </span>
  )
}

export default GroupIcon
