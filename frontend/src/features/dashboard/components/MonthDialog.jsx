import { useEffect, useState } from 'react'
import { api, API_PATHS, errorMessage } from '@/shared/api'
import { userTimeZone } from '@/shared/utils/dateRange'
import { IconCalendar } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import BreakdownList from '@/shared/ui/BreakdownList'
import Amount from '@/shared/ui/Amount'
import ErrorState from '@/shared/ui/ErrorState'
import ItemIcon from '@/shared/ui/ItemIcon'
import Money from '@/shared/ui/Money'
import TrendBars from '@/shared/charts/TrendBars'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import { fillMonthDays, monthLabel } from '../utils'

const Stat = ({ label, tone, children }) => (
  <div className="rounded-2xl bg-muted/60 px-3 py-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={cn('mt-0.5 text-base font-semibold sm:text-lg', tone)}>
      {children}
    </p>
  </div>
)

const Section = ({ title, children }) => (
  <section className="mt-6">
    <h3 className="mb-3 text-sm font-semibold">{title}</h3>
    {children}
  </section>
)

const Details = ({ data }) => {
  const { income, expense, net, month } = data
  const saved = income.total > 0 ? Math.round((net / income.total) * 100) : null
  const daily = fillMonthDays(expense.daily, month)
  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Income" tone="text-[var(--income-color)]">
          <Money value={income.total} plain />
        </Stat>
        <Stat label="Expenses" tone="text-[var(--expense-color)]">
          <Money value={expense.total} plain />
        </Stat>
        <Stat label={net >= 0 ? 'Saved' : 'Overspent'}>
          <Money value={Math.abs(net)} plain />
        </Stat>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {income.count + expense.count} transactions
        {saved !== null &&
          (saved >= 0
            ? ` · you kept ${saved}% of what came in`
            : ` · you spent ${Math.abs(saved)}% more than you earned`)}
      </p>

      {expense.total > 0 && (
        <Section title="Spending by day">
          <TrendBars data={daily} color="var(--expense-color)" />
        </Section>
      )}
      {expense.breakdown.length > 0 && (
        <Section title="Where it went">
          <BreakdownList rows={expense.breakdown} total={expense.total} />
        </Section>
      )}
      {income.breakdown.length > 0 && (
        <Section title="Where it came from">
          <BreakdownList rows={income.breakdown} total={income.total} />
        </Section>
      )}
      {expense.biggest.length > 0 && (
        <Section title="Biggest expenses">
          <ul className="divide-y divide-border">
            {expense.biggest.map((t) => (
              <li key={t._id} className="flex items-center gap-3 py-2.5">
                <ItemIcon name={t.category} icon={t.icon} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.category}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(t.date).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                </div>
                <Amount type="expense" value={t.amount} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {income.count + expense.count === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">
          Nothing was recorded in {monthLabel(month)}.
        </p>
      )}
    </>
  )
}

// Everything about one month, opened from a month card: totals, a daily chart, where
// the money went and came from, and the biggest spends.
const MonthDialog = ({ month, open, onClose }) => {
  const [state, setState] = useState({ month: null, data: null, error: null })

  useEffect(() => {
    if (!open || !month) return
    let live = true
    api
      .get(API_PATHS.DASHBOARD.MONTH, {
        params: { month, tz: userTimeZone() },
      })
      .then((res) => live && setState({ month, data: res.data, error: null }))
      .catch((error) => live && setState({ month, data: null, error }))
    return () => {
      live = false
    }
  }, [open, month])

  const ready = state.month === month
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-[34rem] overflow-y-auto"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader
          icon={IconCalendar}
          title={month ? monthLabel(month) : 'Month'}
          description="Everything in this month"
        />
        <div className="mt-5">
          {ready && state.data ? (
            <Details data={state.data} />
          ) : ready && state.error ? (
            <ErrorState
              title="Couldn't load this month"
              text={errorMessage(state.error)}
            />
          ) : (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-16 rounded-2xl" />
              <Skeleton className="h-40 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default MonthDialog
