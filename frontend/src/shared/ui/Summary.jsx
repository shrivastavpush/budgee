import { Link } from 'react-router-dom'
import { Card } from '@/shared/ui/primitives/card'
import Money from '@/shared/ui/Money'
import { cn } from '@/shared/lib/utils'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { MaskedFill } from '@/shared/privacy/PrivacyMask'
import { countLabel, isOver, netLabel, spentShare } from './summaryUtils'

// Shared by the month and the trip/group views, so both read the same way:
// Income, Expenses, then what was saved (or overspent).

export const SpendBar = ({ totals }) => {
  const { hidden } = usePrivacy()
  return (
    <div
      aria-hidden="true"
      className="h-2 overflow-hidden rounded-full bg-surface-container-high"
    >
      {hidden ? (
        <MaskedFill />
      ) : (
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500',
            isOver(totals) ? 'bg-[var(--expense-color)]' : 'bg-primary'
          )}
          style={{ width: `${spentShare(totals)}%` }}
        />
      )}
    </div>
  )
}

export const StatTile = ({ label, tone, children }) => (
  <div className="rounded-[1.25rem] bg-surface-container px-4 py-3.5 @xl:px-5">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p
      className={cn(
        'mt-0.5 font-display text-lg font-bold tracking-tight sm:text-xl',
        tone
      )}
    >
      {children}
    </p>
  </div>
)

// The three tiles at the top of every detail view.
export const StatGrid = ({ income, expense, net }) => {
  const { hidden } = usePrivacy()
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-2 @md:grid-cols-2 @xl:grid-cols-3 @xl:gap-3">
        <StatTile label="Income" tone="text-[var(--income-color)]">
          <Money value={income} plain />
        </StatTile>
        <StatTile label="Expenses" tone="text-[var(--expense-color)]">
          <Money value={expense} plain />
        </StatTile>
        <StatTile
          label={hidden ? 'Net' : netLabel(net)}
          tone={
            hidden
              ? undefined
              : net >= 0
                ? 'text-[var(--income-color)]'
                : 'text-[var(--expense-color)]'
          }
        >
          <Money value={Math.abs(net)} plain />
        </StatTile>
      </div>
    </div>
  )
}

// A titled block inside a detail view.
export const DetailSection = ({ title, children }) => (
  <section className="mt-6">
    <h3 className="type-title mb-3">{title}</h3>
    {children}
  </section>
)

// One month or one trip/group as a card: header (icon, title, subtitle, badge),
// income and expense rows, the spend bar and a one-line outcome. Pass `to` to make it
// a link or `onClick` to make it a button.
export const SummaryCard = ({
  icon,
  title,
  subtitle,
  badge,
  income,
  expense,
  net,
  count,
  to,
  onClick,
  label,
  className,
}) => {
  const { hidden } = usePrivacy()
  const body = (
    <>
      <div className="flex items-center gap-3">
        {icon}
        <div className="min-w-0 flex-1">
          <p className="type-title truncate">{title}</p>
          {subtitle && (
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {badge && (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-accent-soft px-2.5 py-1 text-[0.6875rem] font-semibold text-primary-strong">
            {badge}
          </span>
        )}
      </div>

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <dt className="text-muted-foreground">Income</dt>
          <dd className="font-display font-bold text-[var(--income-color)]">
            <Money value={income} plain />
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <dt className="text-muted-foreground">Expenses</dt>
          <dd className="font-display font-bold text-[var(--expense-color)]">
            <Money value={expense} plain />
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <SpendBar totals={{ income, expense }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {count === 0 ? (
          'Nothing recorded'
        ) : (
          <>
            <span className="block">
              {hidden ? 'Net' : netLabel(net)}{' '}
              <Money value={Math.abs(net)} plain />
            </span>
            <span className="block">{countLabel(count)}</span>
          </>
        )}
      </p>
    </>
  )
  const inner =
    'block w-full rounded-[inherit] p-5 text-left outline-none sm:p-6'
  return (
    <Card
      data-card
      className={cn(
        'transition-[box-shadow,transform] duration-300 hover:shadow-float focus-within:ring-[3px] focus-within:ring-ring/40',
        className
      )}
    >
      {to ? (
        <Link to={to} viewTransition className={inner}>
          {body}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className={cn(inner, 'cursor-pointer')}
        >
          {body}
        </button>
      )}
    </Card>
  )
}
