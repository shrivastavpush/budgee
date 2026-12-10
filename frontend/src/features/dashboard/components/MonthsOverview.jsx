import { Card } from '@/shared/ui/primitives/card'
import Money from '@/shared/ui/Money'
import { cn } from '@/shared/lib/utils'
import { monthLabel } from '../utils'

// "How much of what came in went out": the bar fills with spending, capped at full.
const spentShare = (m) =>
  m.income > 0
    ? Math.min(100, Math.round((m.expense / m.income) * 100))
    : m.expense > 0
      ? 100
      : 0

const MonthCard = ({ month, current, onOpen }) => {
  const over =
    month.income > 0 ? month.expense > month.income : month.expense > 0
  return (
    <Card
      data-card
      className="transition-shadow hover:shadow-float focus-within:ring-[3px] focus-within:ring-ring/40"
    >
      <button
        type="button"
        onClick={() => onOpen(month.month)}
        aria-label={`${monthLabel(month.month)}: open details`}
        className="block w-full cursor-pointer rounded-[inherit] p-4 text-left outline-none sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold">
            {monthLabel(month.month)}
          </p>
          {current && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-primary-strong">
              Now
            </span>
          )}
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-muted-foreground">Income</dt>
            <dd className="font-semibold text-[var(--income-color)]">
              <Money value={month.income} plain />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-muted-foreground">Expenses</dt>
            <dd className="font-semibold text-[var(--expense-color)]">
              <Money value={month.expense} plain />
            </dd>
          </div>
        </dl>

        <div
          aria-hidden="true"
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-500',
              over ? 'bg-[var(--expense-color)]' : 'bg-primary'
            )}
            style={{ width: `${spentShare(month)}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {month.count === 0 ? (
            'Nothing recorded'
          ) : (
            <>
              {month.net >= 0 ? 'Saved ' : 'Overspent '}
              <Money value={Math.abs(month.net)} plain />
            </>
          )}
        </p>
      </button>
    </Card>
  )
}

// The last three months side by side; tap one for everything in it.
const MonthsOverview = ({ months, onOpen }) => (
  <section aria-labelledby="months-title">
    <h2 id="months-title" className="type-title-lg mb-3">
      Last 3 months
    </h2>
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {months.map((month, i) => (
        <li key={month.month}>
          <MonthCard month={month} current={i === 0} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  </section>
)

export default MonthsOverview
