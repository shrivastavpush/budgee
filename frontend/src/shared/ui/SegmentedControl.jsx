import { cn } from '@/shared/lib/utils'

// Shared pill switch (auth mode, transaction type). The active "thumb" slides
// with a CSS transform, so it needs no JS animation. options: [{ value, label, icon }]
const SegmentedControl = ({
  options,
  value,
  onChange,
  label,
  className,
  disabled,
}) => {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  )
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'relative grid gap-1 rounded-control bg-muted p-1',
        className
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-[calc(var(--radius-control)-0.25rem)] bg-card shadow-card transition-transform duration-500 ease-[var(--spring-soft)] motion-reduce:transition-none"
        style={{
          width: `calc((100% - 0.5rem - ${(options.length - 1) * 0.25}rem) / ${options.length})`,
          transform: `translateX(calc(${index * 100}% + ${index * 0.25}rem))`,
        }}
      />
      {options.map(({ value: v, label: text, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="tab"
          disabled={disabled}
          aria-selected={value === v}
          onClick={(e) => onChange(v, e)}
          className={cn(
            'relative z-10 flex min-h-10 pointer-coarse:min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[calc(var(--radius-control)-0.25rem)] py-2 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
            'disabled:cursor-not-allowed',
            value === v
              ? 'text-foreground'
              : 'text-muted-foreground hover:text-foreground',
            disabled && value !== v && 'opacity-50'
          )}
        >
          {Icon && <Icon aria-hidden="true" />}
          {text}
        </button>
      ))}
    </div>
  )
}

export default SegmentedControl
