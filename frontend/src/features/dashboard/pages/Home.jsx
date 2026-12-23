import { lazy, Suspense, useContext, useMemo, useRef, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { Button } from '@/shared/ui/primitives/button'
import IconButton from '@/shared/ui/IconButton'
import EditProfileDialog from '@/features/auth/components/EditProfileDialog'
import { Card } from '@/shared/ui/primitives/card'
import PageHeader from '@/shared/ui/PageHeader'
import ErrorState from '@/shared/ui/ErrorState'
import { errorMessage } from '@/shared/api'
import { IconPlus, IconUpload, IconUser, IconX } from '@/shared/utils/icons'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { useDashboard } from '../hooks/useDashboard'
import { greeting, monthLabel } from '../utils'
import HeroCard from '../components/HeroCard'
import MonthsOverview from '../components/MonthsOverview'
import SpendingCard from '../components/SpendingCard'
import WeekRecap from '../components/WeekRecap'
import InsightsCard from '../components/InsightsCard'
import GetStarted from '../components/GetStarted'
import { useRecurring } from '@/features/recurring/hooks/useRecurring'
import GoalsCard from '@/features/goals/components/GoalsCard'
import { useGoals } from '@/features/goals/hooks/useGoals'
import AccountsCard from '@/features/accounts/components/AccountsCard'
import { useAccounts } from '@/features/accounts/hooks/useAccounts'
import { prepareOverviewData } from '@/shared/utils/helper'
import GroupsOverview from '../components/GroupsOverview'
import MonthDialog from '../components/MonthDialog'
import { dailyBudgetRoom, monthInsights, weekRecap } from '../insights'
import Reveal from '@/shared/ui/Reveal'
import { DashboardBodySkeleton } from '../components/DashboardSkeleton'
import DueSoon from '@/features/recurring/components/DueSoon.jsx'
import BudgetsCard from '@/features/budget/components/BudgetsCard.jsx'
import { useBudgets } from '@/features/budget/hooks/useBudgets.js'
import { STACK } from '@/shared/ui/layoutStyle'
import { formatDate } from '@/shared/utils/dateFormat.js'
import IconTile from '@/shared/ui/IconTile'
import { storage } from '@/shared/utils/safeStorage.js'

const ImportDialog = lazy(
  () => import('@/features/settings/components/ImportDialog.jsx')
)

const Overview = () => {
  const { user } = useContext(UserContext)
  const { openQuickAdd } = useShell()
  const { hidden } = usePrivacy()
  const { dashboardData: data, error, fetchDashboardData } = useDashboard()
  const root = useRef(null)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  // Dismissed per account on this device; the Settings page always has the option.
  const dismissKey = `budgee-photo-prompt-${user?._id}`
  const [photoDismissed, setPhotoDismissed] = useState(() =>
    Boolean(storage.get(dismissKey))
  )
  const {
    budgets,
    loading: budgetsLoading,
    error: budgetsError,
    fetchBudgets,
    saveBudget,
    removeBudget,
  } = useBudgets()

  const income = data?.totalIncome || 0
  const expense = data?.totalExpense || 0
  const expense30 = data?.last30DaysExpenses?.total ?? 0
  const income30 = data?.last30DaysIncome?.total ?? 0
  const months = data?.months ?? []
  const currentMonth = months[0]
  const groups = data?.groups ?? []
  const [month, setMonth] = useState({ key: null, open: false })

  // 30-day shapes for the hero tiles: income per day, and net (income - spending) per day.
  const series = useMemo(() => {
    const inc = new Map(
      (data?.last30DaysIncome?.daily ?? []).map((d) => [d.date, d.amount])
    )
    const exp = new Map(
      (data?.last30DaysExpenses?.daily ?? []).map((d) => [d.date, d.amount])
    )
    const days = [...new Set([...inc.keys(), ...exp.keys()])].sort()
    return {
      income: days.map((d) => inc.get(d) ?? 0),
      net: days.map((d) => (inc.get(d) ?? 0) - (exp.get(d) ?? 0)),
    }
  }, [data])

  const budgetRoom = useMemo(() => dailyBudgetRoom(budgets), [budgets])
  const {
    goals,
    loading: goalsLoading,
    error: goalsError,
    fetchGoals,
    ...goalActions
  } = useGoals()
  const {
    accounts,
    netWorth,
    assets,
    liabilities,
    history: netWorthHistory,
    loading: accountsLoading,
    error: accountsError,
    fetchAccounts,
    ...accountActions
  } = useAccounts()
  const {
    items: recurringRules,
    loading: recurringLoading,
    error: recurringError,
  } = useRecurring()
  const insights = useMemo(
    () => monthInsights(data?.months, data?.last30DaysExpenses),
    [data]
  )
  const recap = useMemo(
    () =>
      weekRecap(data?.last30DaysExpenses?.daily, data?.last30DaysIncome?.daily),
    [data]
  )

  // The last 30 days as chart points and a category split, from data already loaded.
  const spending = useMemo(() => {
    const block = data?.last30DaysExpenses
    if (!block?.total) return null
    const trend = prepareOverviewData(
      (block.daily ?? []).map((d) => ({ date: d.date, amount: d.amount }))
    ).map(({ month, amount }) => ({
      label: month.replace(/-\d{4}$/, '').replace('-', ' '),
      amount,
    }))
    const week = trend.slice(-7).reduce((t, d) => t + d.amount, 0)
    const before = trend.slice(-14, -7).reduce((t, d) => t + d.amount, 0)
    const categories = (block.breakdown ?? [])
      .slice(0, 5)
      .map((b) => ({ ...b, pct: (b.amount / block.total) * 100 }))
    return {
      trend,
      categories,
      total: block.total,
      weekDelta:
        before > 0 ? Math.round(((week - before) / before) * 100) : null,
    }
  }, [data])

  // No transactions yet: offer quick entry or import as the first action.
  const isNew = Boolean(data) && income === 0 && expense === 0

  const firstName = user?.fullName?.split(' ')[0]

  return (
    <div ref={root} className={STACK}>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description={formatDate(new Date(), 'today')}
      />

      {error && !data ? (
        <Card data-card>
          <ErrorState
            title="Couldn't load your dashboard"
            text={errorMessage(error)}
            onRetry={fetchDashboardData}
          />
        </Card>
      ) : (
        <Reveal
          ready={Boolean(data)}
          skeleton={<DashboardBodySkeleton />}
          className="space-y-6 lg:space-y-8"
        >
          {isNew && (
            <Card data-card className="p-5">
              <h2 className="type-title">Start with your transactions</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add one now, or import a CSV or Excel file. You can review
                imported rows before saving.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button onClick={() => openQuickAdd('expense')}>
                  <IconPlus aria-hidden="true" /> Add a transaction
                </Button>
                <Button variant="outline" onClick={() => setImportOpen(true)}>
                  <IconUpload aria-hidden="true" /> Import a statement
                </Button>
              </div>
            </Card>
          )}

          {/* Stack on phones and portrait tablets; use the rail's extra width in landscape. */}
          <div className="grid grid-cols-1 gap-6 tablet-wide:grid-cols-12 tablet-wide:gap-8">
            <div className="min-w-0 tablet-wide:col-span-12">
              <HeroCard
                period={
                  currentMonth ? monthLabel(currentMonth.month) : 'Last 30 days'
                }
                expense={currentMonth?.expense ?? expense30}
                income={currentMonth?.income ?? income30}
                net={currentMonth?.net ?? income30 - expense30}
                budgetRoom={budgetRoom}
                hidden={hidden}
                incomeSeries={series.income}
                netSeries={series.net}
              />
            </div>

            {!isNew &&
              !(budgetsLoading || goalsLoading || recurringLoading) &&
              !(budgetsError || goalsError || recurringError) && (
                <div className="min-w-0 tablet-wide:col-span-12 [&:empty]:hidden">
                  <GetStarted
                    onAdd={() => openQuickAdd('expense')}
                    done={{
                      transaction: true, // the card only shows once there are transactions
                      budget: budgets.length > 0,
                      recurring: recurringRules.length > 0,
                      goal: goals.length > 0,
                    }}
                  />
                </div>
              )}

            {!isNew && (
              <div className="min-w-0 tablet-wide:col-span-12 [&:empty]:hidden">
                <DueSoon />
              </div>
            )}

            <div
              id="budgets"
              className="min-w-0 scroll-mt-20 tablet-wide:col-start-9 tablet-wide:col-span-4"
            >
              <BudgetsCard
                compact
                budgets={budgets}
                loading={budgetsLoading}
                error={budgetsError}
                onRetry={fetchBudgets}
                suggestions={(data?.last30DaysExpenses?.breakdown ?? []).map(
                  (b) => b.name
                )}
                onSave={saveBudget}
                onRemove={removeBudget}
              />
            </div>

            <div className="min-w-0 space-y-6 tablet-wide:col-start-1 tablet-wide:col-span-8 lg:space-y-8">
              {recap && !isNew && <WeekRecap recap={recap} hidden={hidden} />}
              {insights && !isNew && !hidden && (
                <InsightsCard insights={insights} />
              )}
              {spending && <SpendingCard {...spending} hidden={hidden} />}
              {months.length > 0 && (
                <MonthsOverview
                  months={months}
                  onOpen={(key) => setMonth({ key, open: true })}
                />
              )}
              <GroupsOverview groups={groups} />
            </div>

            <div className="min-w-0 space-y-6 tablet-wide:col-start-9 tablet-wide:col-span-4 lg:space-y-8">
              {!isNew && (
                <div id="goals" className="scroll-mt-20">
                  <GoalsCard
                    goals={goals}
                    loading={goalsLoading}
                    error={goalsError}
                    onRetry={fetchGoals}
                    actions={goalActions}
                  />
                </div>
              )}
              {!isNew && (
                <div id="accounts" className="scroll-mt-20">
                  <AccountsCard
                    accounts={accounts}
                    netWorth={netWorth}
                    assets={assets}
                    liabilities={liabilities}
                    history={netWorthHistory}
                    loading={accountsLoading}
                    error={accountsError}
                    onRetry={fetchAccounts}
                    actions={accountActions}
                  />
                </div>
              )}
            </div>
          </div>

          {!isNew && user && !user.profileImageUrl && !photoDismissed && (
            <Card data-card className="flex items-center gap-3 p-4">
              <IconTile icon={IconUser} />
              <p className="min-w-0 flex-1 text-sm">
                <span className="font-semibold">Add a profile photo</span>
                <span className="block text-xs text-muted-foreground">
                  Make Budgee yours.
                </span>
              </p>
              <Button size="sm" onClick={() => setPhotoOpen(true)}>
                Add photo
              </Button>
              <IconButton
                icon={IconX}
                size="sm"
                label="Dismiss"
                onClick={() => {
                  storage.set(dismissKey, '1')
                  setPhotoDismissed(true)
                }}
              />
            </Card>
          )}

          <MonthDialog
            month={month.key}
            open={month.open}
            onClose={() => setMonth((m) => ({ ...m, open: false }))}
          />
        </Reveal>
      )}
      {photoOpen && <EditProfileDialog onClose={() => setPhotoOpen(false)} />}
      {importOpen && (
        <Suspense fallback={null}>
          <ImportDialog onClose={() => setImportOpen(false)} />
        </Suspense>
      )}
    </div>
  )
}

export default Overview
