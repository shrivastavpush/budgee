const EmptyState = ({ icon: Icon, title, text, action }) => (
  <div className="flex flex-col items-center gap-1 px-6 py-12 text-center">
    {Icon && (
      <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-accent-soft text-xl text-primary">
        <Icon aria-hidden="true" />
      </span>
    )}
    <p className="text-sm font-semibold">{title}</p>
    {text && <p className="max-w-xs text-sm text-muted-foreground">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)

export default EmptyState
