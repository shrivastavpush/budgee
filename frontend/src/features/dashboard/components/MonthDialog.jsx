import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/ui/primitives/button'
import { monthRange } from '@/shared/utils/dateRange'
import { api, API_PATHS, errorMessage } from '@/shared/api'
import { userTimeZone } from '@/shared/utils/dateRange'
import { IconCalendar } from '@/shared/utils/icons'
import BreakdownList from '@/shared/ui/BreakdownList'
import BiggestList from '@/shared/ui/BiggestList'
import ErrorState from '@/shared/ui/ErrorState'
import { DetailSection, StatGrid } from '@/shared/ui/Summary'
import { countLabel } from '@/shared/ui/summaryUtils'
import TrendBars from '@/shared/charts/TrendBars'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import { fillMonthDays, monthLabel } from '../utils'

const Details = ({ data }) => {
  const { income, expense, net, month } = data
  const saved = income.total > 0 ? Math.round((net / income.total) * 100) : null
  const daily = fillMonthDays(expense.daily, month)
  const { from, to } = monthRange(
    Number(month.slice(0, 4)),
    Number(month.slice(5, 7)) - 1
  )
  const range = `from=${from}&to=${to}`
  return (
    <>
      <StatGrid income={income.total} expense={expense.total} net={net} />
      <p className="mt-3 text-xs text-muted-foreground">
        {countLabel(income.count + expense.count)}
        {saved !== null &&
          (saved >= 0
            ? ` · you kept ${saved}% of what came in`
            : ` · you spent ${Math.abs(saved)}% more than you earned`)}
      </p>

      {expense.total > 0 && (
        <DetailSection title="Spending by day">
          <TrendBars data={daily} color="var(--expense-color)" />
        </DetailSection>
      )}
      {expense.breakdown.length > 0 && (
        <DetailSection title="Where it went">
          <BreakdownList
            rows={expense.breakdown}
            total={expense.total}
            type="expense"
          />
        </DetailSection>
      )}
      {income.breakdown.length > 0 && (
        <DetailSection title="Where it came from">
          <BreakdownList
            rows={income.breakdown}
            total={income.total}
            type="income"
          />
        </DetailSection>
      )}
      {expense.biggest.length > 0 && (
        <DetailSection title="Biggest expenses">
          <BiggestList rows={expense.biggest} />
        </DetailSection>
      )}
      {income.count + expense.count > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {expense.count > 0 && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/expense?${range}`}>See expenses</Link>
            </Button>
          )}
          {income.count > 0 && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/income?${range}`}>See income</Link>
            </Button>
          )}
        </div>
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
