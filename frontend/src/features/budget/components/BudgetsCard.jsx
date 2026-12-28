import { useState } from 'react'
import { IconPlus, IconGoal, IconDelete, IconEdit } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { celebrate } from '@/shared/motion'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { MASKED_SHARE } from '@/shared/privacy/PrivacyMask'
import Money from '@/shared/ui/Money'
import Modal from '@/shared/ui/Modal'
import EmptyState from '@/shared/ui/EmptyState'
import { useCategoryNames } from '@/shared/store'
import ErrorState from '@/shared/ui/ErrorState'
import { errorMessage } from '@/shared/api'
import { Button } from '@/shared/ui/primitives/button'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import { Card } from '@/shared/ui/primitives/card'
import ItemIcon from '@/shared/ui/ItemIcon'
import { useItemColor } from '@/shared/utils/itemColor'
import IconButton from '@/shared/ui/IconButton'
import BudgetForm from './BudgetForm'
import { formatDate } from '@/shared/utils/dateFormat.js'
import CardHeading from '@/shared/ui/CardHeading'

const DEFAULT_SUGGESTIONS = ['Food', 'Groceries', 'Rent', 'Travel', 'Bills']

// Radial progress: the category's colour while there is room, warning/over colours after.
const BudgetRing = ({ category, ratio }) => {
  const color = useItemColor(category, 'expense')
  const { hidden } = usePrivacy()
  const R = 19
  const C = 2 * Math.PI * R
  const stroke =
    ratio > 1
      ? 'var(--expense-color)'
      : ratio >= 0.8
        ? 'var(--warn-color)'
        : color
  return (
    <div
      className="relative size-14 shrink-0"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={
        hidden ? undefined : Math.min(Math.round(ratio * 100), 100)
      }
      aria-valuetext={
        hidden
          ? 'Hidden'
          : `${Math.min(Math.round(ratio * 100), 100)} percent`
      }
      aria-label={`${category} budget used`}
    >
      <svg viewBox="0 0 48 48" className="size-full -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={R}
          fill="none"
          stroke="var(--surface-container-high)"
          strokeWidth="6"
        />
        <circle
          cx="24"
          cy="24"
          r={R}
          fill="none"
          stroke={hidden ? 'var(--outline-variant)' : stroke}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={hidden ? '3 7' : `${Math.min(ratio, 1) * C} ${C}`}
          style={{ transition: 'stroke-dasharray 700ms var(--spring-settle)' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-xs font-bold">
        {hidden ? MASKED_SHARE : `${Math.round(ratio * 100)}%`}
      </span>
    </div>
  )
}

const monthLabel = () => formatDate(new Date(), 'month')

const BudgetsCard = ({
  compact = false,
  className,
  budgets,
  loading,
  error,
  onRetry,
  suggestions = [],
  onSave,
  onRemove,
}) => {
  const { hidden } = usePrivacy()
  const [dialog, setDialog] = useState(null) // null | { budget? }
  // Your own categories first, then what you spend in, then a few common ones.
  const categories = useCategoryNames('expense')
  const picks = [
    ...new Set([...categories, ...suggestions, ...DEFAULT_SUGGESTIONS]),
  ].filter(
    (s) => !budgets.some((b) => b.category.toLowerCase() === s.toLowerCase())
  )

  const save = async (values) => {
    const isNew = !dialog?.budget
    if (await onSave(values)) {
      setDialog(null)
      if (isNew) celebrate() // a first small win: budget set
    }
  }

  return (
    <Card data-card className={className}>
      <CardHeading
        title="Budgets"
        description={`Monthly limits · ${monthLabel()}`}
        action={
          budgets.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              onClick={() => setDialog({})}
            >
              <IconPlus aria-hidden="true" /> {compact ? 'Add' : 'Add budget'}
            </Button>
          )
        }
      />

      {loading ? (
        <div
          className={cn(
            'grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2',
            compact ? 'tablet-wide:grid-cols-1' : 'lg:grid-cols-3'
          )}
        >
          <Skeleton className="h-[5.25rem]" />
          <Skeleton className="h-[5.25rem]" />
          <Skeleton className="h-[5.25rem]" />
        </div>
      ) : error && budgets.length === 0 ? (
        <ErrorState
          title="Couldn't load budgets"
          text={errorMessage(error)}
          onRetry={onRetry}
        />
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={IconGoal}
          title="Set a monthly budget"
          text="Pick a category and a limit, and Budgee shows how much of it you've used this month."
          action={
            <Button size="sm" onClick={() => setDialog({})}>
              <IconPlus aria-hidden="true" /> Set a budget
            </Button>
          }
        />
      ) : (
        <ul
          className={cn(
            'grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2',
            compact ? 'tablet-wide:grid-cols-1' : 'lg:grid-cols-3'
          )}
        >
          {budgets.map((b) => {
            const ratio = b.limit ? b.spent / b.limit : 0
            const left = b.limit - b.spent
            return (
              <li key={b.id} className="group flex items-center gap-2 sm:gap-3">
                <BudgetRing category={b.category} ratio={ratio} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                      <ItemIcon name={b.category} type="expense" size="sm" />
                      <span className="truncate">{b.category}</span>
                    </p>
                    <div className="flex items-center gap-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
                      <IconButton
                        size="sm"
                        icon={IconEdit}
                        label={`Edit ${b.category} budget`}
                        onClick={() => setDialog({ budget: b })}
                      />
                      <IconButton
                        size="sm"
                        icon={IconDelete}
                        tone="danger"
                        label={`Remove ${b.category} budget`}
                        onClick={() => onRemove(b.id)}
                      />
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <Money value={b.spent} plain /> of{' '}
                    <Money value={b.limit} plain />
                  </p>
                  <p
                    className={`mt-0.5 text-xs font-semibold ${
                      hidden
                        ? 'text-muted-foreground'
                        : ratio > 1
                          ? 'text-[var(--expense-color)]'
                          : ratio >= 0.8
                            ? 'text-[var(--warn-color)]'
                            : 'text-muted-foreground'
                    }`}
                  >
                    {hidden ? (
                      <>
                        <Money value={left} plain /> left
                      </>
                    ) : ratio > 1 ? (
                      <>
                        <Money value={-left} plain /> over
                      </>
                    ) : (
                      <>
                        <Money value={left} plain /> left
                      </>
                    )}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Modal
        isOpen={dialog !== null}
        onClose={() => setDialog(null)}
        icon={IconGoal}
        title={dialog?.budget ? 'Edit budget' : 'Set a budget'}
        description="Limits reset on the 1st of every month."
      >
        {dialog && (
          <BudgetForm
            key={dialog.budget?.id ?? 'new'}
            initial={dialog.budget}
            suggestions={picks}
            onSubmit={save}
          />
        )}
      </Modal>
    </Card>
  )
}

export default BudgetsCard
