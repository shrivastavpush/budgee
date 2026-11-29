import { Card } from '@/shared/ui/primitives/card'
import { cn } from '@/shared/lib/utils'
import Sparkline from '@/shared/charts/Sparkline'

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
}) => (
  <Card
    data-card
    className="flex items-center gap-4 p-5 transition-shadow hover:shadow-md"
  >
    <span
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-xl text-xl',
        tones[tone].chip
      )}
    >
      <Icon aria-hidden="true" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="truncate text-xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
    {spark && (
      <Sparkline
        data={spark}
        color={tones[tone].color}
        className="hidden h-9 w-24 shrink-0 sm:block"
      />
    )}
  </Card>
)

export default StatCard
