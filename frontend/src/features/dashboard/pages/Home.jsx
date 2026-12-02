import { useContext, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useShell } from '@/app/shell/ShellContext'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { Button } from '@/shared/ui/primitives/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'
import ErrorState from '@/shared/ui/ErrorState'
import { errorMessage } from '@/shared/utils/errorMessage'
import { Badge } from '@/shared/ui/primitives/badge'
import StatCard from '@/shared/ui/StatCard'
import TransactionList from '@/shared/ui/TransactionList'
import TrendBars from '@/shared/charts/TrendBars'
import {
  IconArrowRight,
  IconPlus,
  IconTrendingDown,
  IconTrendingUp,
} from '@/shared/utils/icons'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import Money from '@/shared/ui/Money'
import Private from '@/shared/privacy/Private'
import { useDashboard } from '../hooks/useDashboard'
import {
  dailyTotals,
  fillDaily,
  greeting,
  topBreakdown,
  withShare,
} from '../utils'
import HeroCard from '../components/HeroCard'
import SpendingCard from '../components/SpendingCard'
import { safeToSpend } from '../insights'
import { DashboardBodySkeleton } from '../components/DashboardSkeleton'
import BudgetsCard from '../../budget/components/BudgetsCard'
import { useBudgets } from '../../budget/hooks/useBudgets'

const Overview = () => {
  const { user } = useContext(UserContext)
  const { openQuickAdd, refreshKey } = useShell()
  const { hidden } = usePrivacy()
  const {
    dashboardData: data,
    loading,
    error,
    fetchDashboardData,
  } = useDashboard()
  const root = useRef(null)
  const {
    budgets,
    loading: budgetsLoading,
    error: budgetsError,
    fetchBudgets,
    saveBudget,
    removeBudget,
  } = useBudgets()

  useEffect(() => {
    fetchDashboardData()
    fetchBudgets()
  }, [fetchDashboardData, fetchBudgets, refreshKey])

  // Prefer the server's whole-window aggregates; the 10-row transaction list is
  // only a fallback (older API) and would under-count.
  const expenseWindow = data?.last30DaysExpenses
  const incomeWindow = data?.last30DaysIncome
  const spendTrend = useMemo(
    () =>
      expenseWindow?.daily
        ? fillDaily(expenseWindow.daily, 30)
        : dailyTotals(expenseWindow?.transactions ?? [], 30),
    [expenseWindow]
  )
  const incomeTrend = useMemo(
    () =>
      incomeWindow?.daily
        ? fillDaily(incomeWindow.daily, 30)
        : dailyTotals(incomeWindow?.transactions ?? [], 30),
    [incomeWindow]
  )
  // Last 7 days of spending vs the 7 days before (null when there's no baseline).
  const weekDelta = useMemo(() => {
    const sumOf = (rows) => rows.reduce((t, r) => t + r.amount, 0)
    const recent = sumOf(spendTrend.slice(-7))
    const prior = sumOf(spendTrend.slice(-14, -7))
    return prior > 0 ? Math.round(((recent - prior) / prior) * 100) : null
  }, [spendTrend])
  const topCategories = useMemo(
    () =>
      expenseWindow?.breakdown
        ? withShare(expenseWindow.breakdown, expenseWindow.total)
        : topBreakdown(expenseWindow?.transactions ?? [], 'category'),
    [expenseWindow]
  )
  const recent = useMemo(
    () =>
      (data?.recentTransactions ?? []).slice(0, 6).map((t) => ({
        id: t._id,
        title: t.type === 'expense' ? t.category : t.source,
        icon: t.icon,
        date: t.date,
        amount: t.amount,
        type: t.type,
      })),
    [data]
  )

  const balance = data?.totalBalance || 0
  const income = data?.totalIncome || 0
  const expense = data?.totalExpense || 0
  const income30 =
    incomeWindow?.total ?? incomeTrend.reduce((t, d) => t + d.amount, 0)
  const expense30 =
    expenseWindow?.total ?? spendTrend.reduce((t, d) => t + d.amount, 0)
  const savedPct =
    income > 0 ? Math.max(0, Math.round((balance / income) * 100)) : 0

  const safe = useMemo(() => safeToSpend(budgets), [budgets])

  // Nothing recorded yet: show the get-started steps instead of empty charts.
  const isNew = Boolean(data) && income === 0 && expense === 0

  const firstName = user?.fullName?.split(' ')[0]

  return (
    <div ref={root} className="space-y-6 lg:space-y-8">
      <header data-card>
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </h1>
      </header>

      {loading && !data ? (
        <DashboardBodySkeleton />
      ) : error && !data ? (
        <Card data-card>
          <ErrorState
            title="Couldn't load your dashboard"
            text={errorMessage(error)}
            onRetry={fetchDashboardData}
          />
        </Card>
      ) : (
        <>
          {isNew && (
            <Card data-card className="p-5">
              <h2 className="text-lg font-semibold tracking-tight">
                Let's get you started
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Three quick steps and this page fills up with insights.
              </p>
              <ol className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    n: 1,
                    title: 'Add an expense',
                    text: 'Try typing “coffee 120”.',
                    action: () => openQuickAdd('expense'),
                  },
                  {
                    n: 2,
                    title: 'Add income',
                    text: 'Salary, freelance, anything.',
                    action: () => openQuickAdd('income'),
                  },
                  {
                    n: 3,
                    title: 'Set a budget',
                    text: 'Get alerts before you overspend.',
                    action: () =>
                      document
                        .getElementById('budgets')
                        ?.scrollIntoView({ behavior: 'smooth' }),
                  },
                ].map((step) => (
                  <li key={step.n}>
                    <button
                      type="button"
                      onClick={step.action}
                      className="flex h-full w-full cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left outline-none hover:border-accent-border hover:bg-accent-soft focus-visible:ring-[3px] focus-visible:ring-ring/40"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                        {step.n}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">
                          {step.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {step.text}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {/* One grid for every screen: stacked on phones; on large screens balance
              is full width, then trend and recent activity (8) beside a tall budgets column (4). */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="min-w-0 lg:col-span-12">
              <HeroCard
                balance={balance}
                income30={income30}
                expense30={expense30}
                safe={safe}
                hidden={hidden}
                hint={
                  hidden
                    ? 'Amounts are hidden. Tap the eye to show them.'
                    : income > 0
                      ? `You've kept ${savedPct}% of everything you've earned.`
                      : 'Add your first income to see your balance grow.'
                }
              />
            </div>

            <div className="min-w-0 lg:col-span-8">
              <SpendingCard
                trend={spendTrend}
                categories={topCategories}
                total={expense30}
                weekDelta={weekDelta}
                hidden={hidden}
              />
            </div>

            {/* Spans two rows so it sits beside both the trend and the activity list. */}
            <div
              id="budgets"
              className="scroll-mt-20 lg:col-span-4 lg:row-span-2"
            >
              <BudgetsCard
                compact
                className="lg:h-full"
                budgets={budgets}
                loading={budgetsLoading}
                error={budgetsError}
                onRetry={fetchBudgets}
                suggestions={(expenseWindow?.breakdown ?? []).map(
                  (b) => b.name
                )}
                onSave={saveBudget}
                onRemove={removeBudget}
              />
            </div>

            <Card data-card className="overflow-hidden lg:col-span-8">
              <CardHeader className="pb-3">
                <div>
                  <CardTitle>Recent activity</CardTitle>
                  <CardDescription>Your latest transactions</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/expense">
                    View all <IconArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <TransactionList
                items={recent}
                emptyTitle="No transactions yet"
                emptyText="Record your first income or expense to get started."
                emptyAction={
                  <Button size="sm" onClick={() => openQuickAdd('expense')}>
                    <IconPlus aria-hidden="true" /> Add transaction
                  </Button>
                }
              />
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

export default Overview
