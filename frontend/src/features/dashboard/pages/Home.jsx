import { useContext, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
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
import { Skeleton } from '@/shared/ui/primitives/skeleton'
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
import BudgetsCard from '../../budget/components/BudgetsCard'
import { useBudgets } from '../../budget/hooks/useBudgets'

const DashboardSkeleton = () => (
  <div className="space-y-4">
    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-52 lg:col-span-2" />
      <div className="grid gap-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-80 lg:col-span-2" />
      <Skeleton className="h-80" />
    </div>
    <Skeleton className="h-72" />
  </div>
)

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
  const topSources = useMemo(
    () =>
      incomeWindow?.breakdown
        ? withShare(incomeWindow.breakdown, incomeWindow.total)
        : topBreakdown(incomeWindow?.transactions ?? [], 'source'),
    [incomeWindow]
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
  const incomeShare =
    income + expense > 0 ? (income / (income + expense)) * 100 : 50

  // Staggered entrance once data has rendered.
  useGSAP(
    () => {
      if (loading) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-card]', {
          y: 16,
          opacity: 0,
          duration: 0.5,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'all',
        })
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [loading] }
  )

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
        <DashboardSkeleton />
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-3">
            <Card
              data-card
              className="bg-[linear-gradient(135deg,var(--accent-soft),var(--surface)_65%)] p-6 lg:col-span-2"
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
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => openQuickAdd('income')}>
                    <LuPlus aria-hidden="true" /> Income
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openQuickAdd('expense')}
                  >
                    <LuPlus aria-hidden="true" /> Expense
                  </Button>
                </div>
              </div>

              <Private className="mt-8">
                <div
                  className="flex h-2 overflow-hidden rounded-full bg-[var(--expense-color)]/25"
                  role="img"
                  aria-label={`Income ${Math.round(incomeShare)} percent, expenses ${Math.round(100 - incomeShare)} percent`}
                >
                  <div
                    className="h-full rounded-full bg-[var(--income-color)]"
                    style={{ width: `${incomeShare}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>Income</span>
                  <span>Expenses</span>
                </div>
              </Private>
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

          <BudgetsCard
            budgets={budgets}
            loading={budgetsLoading}
            suggestions={(expenseWindow?.breakdown ?? []).map((b) => b.name)}
            onSave={saveBudget}
            onRemove={removeBudget}
          />

          <section className="grid gap-4 lg:grid-cols-3">
            <Card data-card className="overflow-hidden lg:col-span-2">
              <CardHeader className="pb-3">
                <div>
                  <CardTitle>Recent activity</CardTitle>
                  <CardDescription>Your latest transactions</CardDescription>
                </div>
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
            <Breakdown
              title="Income sources"
              description="Last 30 days"
              items={topSources}
              barClass="bg-[var(--income-color)]"
            />
          </section>
        </>
      )}
    </div>
  )
}

export default Overview
