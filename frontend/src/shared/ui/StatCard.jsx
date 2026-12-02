import { Card } from '@/shared/ui/primitives/card'
import { cn } from '@/shared/lib/utils'
import Sparkline from '@/shared/charts/Sparkline'
import RollingNumber from '@/shared/ui/RollingNumber'
import { usePrivacy } from '@/shared/privacy/usePrivacy'

const tones = {
  income: {
    chip: 'bg-[var(--income-soft)] text-[var(--income-color)]',
    color: 'var(--income-color)',
  },
  expense: {
    chip: 'bg-[var(--expense-soft)] text-[var(--expense-color)]',
    color: 'var(--expense-color)',
  },
  neutral: { chip: 'bg-muted text-muted-foreground', color: 'var(--accent)' },
}

const StatCard = ({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'neutral',
  spark,
  className,
}) => {
  const { hidden } = usePrivacy()
  return (
    <Card
      data-card
      className={cn(
        'flex flex-col items-start gap-3 p-4 transition-shadow hover:shadow-float sm:flex-row sm:items-center sm:gap-4 sm:p-5',
        className
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-2xl text-xl',
          tones[tone].chip
        )}
      >
        <Icon aria-hidden="true" />
      </span>
      <div className="w-full min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-lg font-semibold tracking-tight sm:text-xl">
          {typeof value === 'string' ? <RollingNumber value={value} /> : value}
        </p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {spark && (
        <Sparkline
          data={spark}
          color={tones[tone].color}
          className={cn(
            'hidden h-9 w-24 shrink-0  sm:block',
            hidden && 'pointer-events-none origin-bottom scale-y-50 opacity-0'
          )}
        />
      )}
    </Card>
  )
}

export default StatCard
