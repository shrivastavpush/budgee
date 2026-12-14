import { cn } from '@/shared/lib/utils'
import { emojiFor } from '@/shared/utils/emoji'
import { useCategoryLook } from '@/shared/store'
import { categoryTint } from '@/shared/utils/categoryStyle'

// Stable, pleasant colour per name for the initial-letter fallback.
const hueOf = (text = '') =>
  [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

const SIZES = {
  sm: 'size-6 rounded-control text-sm',
  md: 'size-11 rounded-[1.1rem] text-xl',
}

// Icon chip for a transaction, budget or recurring rule. Nobody picks it:
//   1. an old picked icon (image URL saved by earlier versions), if there is one
//   2. an emoji derived from the name ("Groceries" -> 🛒)
//   3. the name's first letter on a coloured tile
const ItemIcon = ({
  name,
  icon,
  type,
  size = 'md',
  muted = false,
  className,
}) => {
  // A category the user styled (colour, emoji) wins over the derived look.
  const look = useCategoryLook(name, type)
  const tint = categoryTint(look?.color)
  const tintStyle = tint
    ? { background: `color-mix(in srgb, ${tint} 20%, var(--surface))` }
    : undefined
  const base = cn(
    'flex shrink-0 items-center justify-center',
    SIZES[size],
    muted && 'opacity-50 grayscale',
    className
  )

  if (icon) {
    return (
      <span className={cn(base, 'bg-muted')}>
        <img
          src={icon}
          alt=""
          className={size === 'sm' ? 'size-4' : 'size-6'}
        />
      </span>
    )
  }

  const emoji = look?.icon || emojiFor(name, type)
  if (emoji) {
    return (
      <span
        aria-hidden="true"
        className={cn(base, 'bg-muted leading-none')}
        style={tintStyle}
      >
        {emoji}
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(base, 'avatar-initial font-bold')}
      style={{ '--h': hueOf(name) }}
    >
      {String(name || '?')
        .charAt(0)
        .toUpperCase()}
    </span>
  )
}

export default ItemIcon
