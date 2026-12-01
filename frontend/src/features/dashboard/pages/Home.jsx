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
import { Badge } from '@/shared/ui/primitives/badge'
import StatCard from '@/shared/ui/StatCard'
import TransactionList from '@/shared/ui/TransactionList'
import TrendBars from '@/shared/charts/TrendBars'
import {
  LuArrowRight,
  LuPlus,
  LuTrendingDown,
  LuTrendingUp,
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
import Breakdown from '../components/Breakdown'
import { buildInsights, safeToSpend } from '../insights'
import { DashboardBodySkeleton } from '../components/DashboardSkeleton'
import BudgetsCard from '../../budget/components/BudgetsCard'
import { useBudgets } from '../../budget/hooks/useBudgets'

const Overview = () => {
  const { user } = useContext(UserContext)
  const { openQuickAdd, refreshKey } = useShell()
  const { hidden } = usePrivacy()
  const { dashboardData: data, loading, fetchDashboardData } = useDashboard()
  const root = useRef(null)
  const {
    budgets,
    loading: budgetsLoading,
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
  const savedPct =
    income > 0 ? Math.max(0, Math.round((balance / income) * 100)) : 0

  const safe = useMemo(() => safeToSpend(budgets), [budgets])
  const insights = useMemo(
    () => buildInsights({ budgets, weekDelta, topCategories }),
    [budgets, weekDelta, topCategories]
  )

  // Nothing recorded yet: show the get-started steps instead of empty charts.
  const isNew = Boolean(data) && income === 0 && expense === 0

  const firstName = user?.fullName?.split(' ')[0]

  return (
    <div ref={root} className="space-y-6">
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
      ) : (
        <>
          {isNew && (
            <Card data-card className="p-6">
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

          <section className="grid gap-4 lg:grid-cols-3">
            <Card
              data-card
              className="bg-[linear-gradient(135deg,var(--accent-soft),var(--surface)_65%)] flex flex-col justify-center p-6 lg:col-span-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total balance
                  </p>
                  <p className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">
                    <Money value={balance} />
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {hidden
                      ? 'Amounts are hidden. Tap the eye to show them.'
                      : income > 0
                        ? `You've kept ${savedPct}% of everything you've earned.`
                        : 'Add your first income to see your balance grow.'}
                  </p>
                </div>
              </div>

              {safe && !hidden && (
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-border bg-card/70 px-4 py-3">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Safe to spend today
                    </p>
                    <p
                      className={`text-xl font-semibold ${safe.over ? 'text-[var(--expense-color)]' : ''}`}
                    >
                      <Money value={safe.perDay} plain />
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {safe.over
                      ? 'Your budgets are used up for this month.'
                      : `${safe.daysLeft} days left across ${safe.count} ${safe.count === 1 ? 'budget' : 'budgets'}.`}
                  </p>
                </div>
              )}
            </Card>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
              <StatCard
                icon={LuTrendingUp}
                tone="income"
                label="Total income"
                value={<Money value={income} />}
                spark={incomeTrend.map((d) => d.amount)}
              />
              <StatCard
                icon={LuTrendingDown}
                tone="expense"
                label="Total expenses"
                value={<Money value={expense} />}
                spark={spendTrend.map((d) => d.amount)}
              />
            </div>
          </section>

          {insights.length > 0 && !hidden && (
            <ul data-card className="grid gap-2 sm:grid-cols-3">
              {insights.map((i) => (
                <li
                  key={i.id}
                  className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
                    i.tone === 'bad'
                      ? 'border-transparent bg-[var(--expense-soft)]'
                      : i.tone === 'warn'
                        ? 'border-border bg-card'
                        : i.tone === 'good'
                          ? 'border-transparent bg-[var(--income-soft)]'
                          : 'border-border bg-card'
                  }`}
                >
                  <span aria-hidden="true" className="text-lg leading-5">
                    {i.emoji}
                  </span>
                  <span className="text-foreground">{i.text}</span>
                </li>
              ))}
            </ul>
          )}

          <section className="grid gap-4 lg:grid-cols-3">
            <Card data-card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Spending</CardTitle>
                  <CardDescription>
                    Daily expenses, last 30 days
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {weekDelta !== null && !hidden && (
                    <Badge
                      className="whitespace-nowrap"
                      variant={weekDelta > 0 ? 'expense' : 'income'}
                    >
                      {weekDelta > 0 ? '↑' : '↓'} {Math.abs(weekDelta)}% vs
                      prior 7 days
                    </Badge>
                  )}
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/expense">
                      View all <LuArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <TrendBars
                  data={spendTrend}
                  color="var(--expense-color)"
                  height={240}
                />
              </CardContent>
            </Card>
            <Breakdown
              title="Top categories"
              description="Where your money went"
              items={topCategories}
              barClass="bg-[var(--expense-color)]"
            />
          </section>

          <div id="budgets" className="scroll-mt-20">
            <BudgetsCard
              budgets={budgets}
              loading={budgetsLoading}
              suggestions={(expenseWindow?.breakdown ?? []).map((b) => b.name)}
              onSave={saveBudget}
              onRemove={removeBudget}
            />
          </div>

          <Card data-card className="overflow-hidden">
            <CardHeader className="pb-3">
              <div>
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>Your latest transactions</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/expense">
                  View all <LuArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <TransactionList
              items={recent}
              emptyTitle="No transactions yet"
              emptyText="Record your first income or expense to get started."
              emptyAction={
                <Button size="sm" onClick={() => openQuickAdd('expense')}>
                  <LuPlus aria-hidden="true" /> Add transaction
                </Button>
              }
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default Overview
