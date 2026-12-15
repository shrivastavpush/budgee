import Logo from '@/shared/assets/Budgee.webp'

// Empty lists: the mascot bobbing on a soft blob, with the section's icon as a badge.
const EmptyState = ({ icon: Icon, title, text, action }) => (
  <div className="flex flex-col items-center gap-1 px-6 py-12 text-center">
    <div className="relative mb-4 size-28">
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-[2.25rem] bg-accent-soft"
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
          className="absolute -right-2 -bottom-2 flex size-10 items-center justify-center rounded-full bg-foreground text-lg text-background shadow-float"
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
