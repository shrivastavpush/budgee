import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useShell } from '@/app/shell/ShellContext'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { Button } from '@/shared/ui/primitives/button'
import IconButton from '@/shared/ui/IconButton'
import EditProfileDialog from '@/features/auth/components/EditProfileDialog'
import { Card } from '@/shared/ui/primitives/card'
import PageHeader from '@/shared/ui/PageHeader'
import ErrorState from '@/shared/ui/ErrorState'
import { errorMessage } from '@/shared/api'
import { IconUser, IconX } from '@/shared/utils/icons'
import { formatINRWhole } from '@/shared/utils/helper'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { useDashboard } from '../hooks/useDashboard'
import { greeting } from '../utils'
import HeroCard from '../components/HeroCard'
import MonthsOverview from '../components/MonthsOverview'
import GroupsOverview from '../components/GroupsOverview'
import MonthDialog from '../components/MonthDialog'
import { safeToSpend } from '../insights'
import { DashboardBodySkeleton } from '../components/DashboardSkeleton'
import DueSoon from '@/features/recurring/components/DueSoon.jsx'
import BudgetsCard from '@/features/budget/components/BudgetsCard.jsx'
import { useBudgets } from '@/features/budget/hooks/useBudgets.js'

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
  const [photoOpen, setPhotoOpen] = useState(false)
  // Dismissed per account on this device; the Settings page always has the option.
  const dismissKey = `budgee-photo-prompt-${user?._id}`
  const [photoDismissed, setPhotoDismissed] = useState(() =>
    Boolean(localStorage.getItem(dismissKey))
  )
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

  const balance = data?.totalBalance || 0
  const income = data?.totalIncome || 0
  const expense = data?.totalExpense || 0
  const expense30 = data?.last30DaysExpenses?.total ?? 0
  const months = data?.months ?? []
  const groups = data?.groups ?? []
  const [month, setMonth] = useState({ key: null, open: false })

  const safe = useMemo(() => safeToSpend(budgets), [budgets])

  // Nothing recorded yet: show the get-started steps instead of empty charts.
  const isNew = Boolean(data) && income === 0 && expense === 0

  const firstName = user?.fullName?.split(' ')[0]

  const steps = [
    {
      title: 'Add an expense',
      text: 'Try typing “coffee 120”.',
      action: () => openQuickAdd('expense'),
    },
    {
      title: 'Add income',
      text: 'Salary, freelance, anything.',
      action: () => openQuickAdd('income'),
    },
    {
      title: 'Set a budget',
      text: 'Get alerts before you overspend.',
      action: () =>
        document
          .getElementById('budgets')
          ?.scrollIntoView({ behavior: 'smooth' }),
    },
    // Signing up no longer asks for a photo; offer it here instead.
    ...(user && !user.profileImageUrl
      ? [
          {
            title: 'Add a photo',
            text: 'Make Budgee yours.',
            action: () => setPhotoOpen(true),
          },
        ]
      : []),
  ].map((step, i) => ({ ...step, n: i + 1 }))

  return (
    <div ref={root} className="space-y-6 lg:space-y-8">
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description={new Date().toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      />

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
                {steps.length === 3 ? 'Three' : 'Four'} quick steps and this
                page fills up with insights.
              </p>
              <ol
                className={`mt-4 grid gap-3 ${steps.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}
              >
                {steps.map((step) => (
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

          {!isNew && user && !user.profileImageUrl && !photoDismissed && (
            <Card data-card className="flex items-center gap-3 p-4">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xl text-primary"
              >
                <IconUser />
              </span>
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
                  localStorage.setItem(dismissKey, '1')
                  setPhotoDismissed(true)
                }}
              />
            </Card>
          )}

          {!isNew && <DueSoon />}

          {/* One grid for every screen: stacked on phones (total, months, trips and
              groups, budgets); on large screens the total is full width, then months
              and groups (8) beside a tall budgets column (4). */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="min-w-0 lg:col-span-12">
              <HeroCard
                expense={expense}
                income={income}
                balance={balance}
                safe={safe}
                hidden={hidden}
                hint={
                  hidden
                    ? 'Amounts are hidden. Tap the eye to show them.'
                    : expense30 > 0
                      ? `${formatINRWhole(expense30)} of it in the last 30 days.`
                      : 'Nothing spent in the last 30 days.'
                }
              />
            </div>

            <div className="min-w-0 space-y-6 lg:col-span-8 lg:space-y-8">
              {months.length > 0 && (
                <MonthsOverview
                  months={months}
                  onOpen={(key) => setMonth({ key, open: true })}
                />
              )}
              <GroupsOverview groups={groups} />
            </div>

            <div id="budgets" className="scroll-mt-20 lg:col-span-4">
              <BudgetsCard
                compact
                className="lg:h-full"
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
          </div>

          <MonthDialog
            month={month.key}
            open={month.open}
            onClose={() => setMonth((m) => ({ ...m, open: false }))}
          />
        </>
      )}
      {photoOpen && <EditProfileDialog onClose={() => setPhotoOpen(false)} />}
    </div>
  )
}

export default Overview
