import Logo from '@/shared/assets/Budgee.webp'
import { cn } from '@/shared/lib/utils'

// The one "nothing here" / "something is off" view: the mascot on a tilted blob with a
// badge for the section's icon. `tone="danger"` is the same layout in warning colours
// (errors, offline), so empty, no-match and failed states all read as one family.
// `compact` is for small spots (inside a dialog).
const EmptyState = ({
  icon: Icon,
  title,
  text,
  action,
  tone = 'default',
  compact = false,
}) => (
  <div
    className={cn(
      'flex flex-col items-center gap-1 px-6 text-center',
      compact ? 'py-6' : 'py-12'
    )}
  >
    <div className={cn('relative mb-4', compact ? 'size-20' : 'size-28')}>
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 rounded-[2.25rem]',
          tone === 'danger' ? 'bg-[var(--expense-soft)]' : 'bg-accent-soft'
        )}
        style={{ rotate: '-8deg' }}
      />
      <img
        src={Logo}
        alt=""
        className="empty-float relative size-full object-contain p-3"
      />
      {Icon && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute -right-2 -bottom-2 flex items-center justify-center rounded-full shadow-float',
            compact ? 'size-8 text-base' : 'size-10 text-lg',
            tone === 'danger'
              ? 'bg-[var(--expense-color)] text-[var(--on-destructive)]'
              : 'bg-foreground text-background'
          )}
        >
          <Icon />
        </span>
      )}
    </div>
    <p className="type-title-lg">{title}</p>
    {text && <p className="max-w-xs text-sm text-muted-foreground">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)

export default EmptyState
