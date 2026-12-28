import { useState } from 'react'
import { IconDelete, IconEdit, IconGoal, IconPlus } from '@/shared/utils/icons'
import { celebrate } from '@/shared/motion'
import { usePrivacy } from '@/shared/privacy/usePrivacy'
import { MASKED_SHARE } from '@/shared/privacy/PrivacyMask'
import { errorMessage } from '@/shared/api'
import Money from '@/shared/ui/Money'
import Modal from '@/shared/ui/Modal'
import EmptyState from '@/shared/ui/EmptyState'
import ErrorState from '@/shared/ui/ErrorState'
import IconButton from '@/shared/ui/IconButton'
import CardHeading from '@/shared/ui/CardHeading'
import { Button } from '@/shared/ui/primitives/button'
import { Card } from '@/shared/ui/primitives/card'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import DeleteAlert from '@/shared/ui/DeleteAlert'
import { formatDate } from '@/shared/utils/dateFormat.js'
import { goalProgress } from '../progress'
import { GoalForm, MoveForm } from './GoalForms'

const Bar = ({ ratio, name }) => {
  const { hidden } = usePrivacy()
  return (
    <div
      className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-container-high)]"
      role="progressbar"
      aria-label={`${name} progress`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={hidden ? undefined : Math.round(ratio * 100)}
      aria-valuetext={
        hidden ? 'Hidden' : `${Math.round(ratio * 100)} percent`
      }
    >
      <div
        className="h-full rounded-full bg-[var(--income-color)]"
        style={{
          width: hidden ? '0%' : `${ratio * 100}%`,
          transition: 'width 700ms var(--spring-settle)',
        }}
      />
    </div>
  )
}

// Savings goals: set a target, add money as you go, see what's left.
const GoalsCard = ({ goals, loading, error, onRetry, actions }) => {
  const { hidden } = usePrivacy()
  // null | { kind: 'edit', goal? } | { kind: 'add' | 'withdraw', goal }
  const [dialog, setDialog] = useState(null)
  const [removing, setRemoving] = useState(null) // the goal being removed

  const save = async (values) => {
    const ok = dialog.goal
      ? await actions.update(dialog.goal.id, values)
      : await actions.create(values)
    if (ok) setDialog(null)
  }
  const move = async (amount) => {
    const { goal, kind } = dialog
    if (!(await actions.move(goal.id, amount, kind))) return
    setDialog(null)
    const justReached =
      kind === 'add' &&
      goal.saved < goal.target &&
      goal.saved + Number(amount) >= goal.target
    if (justReached) celebrate()
  }

  return (
    <Card data-card>
      <CardHeading
        title="Savings goals"
        description="Set money aside for something that matters"
        action={
          goals.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              onClick={() => setDialog({ kind: 'edit' })}
            >
              <IconPlus aria-hidden="true" /> Add
            </Button>
          )
        }
      />

      {loading ? (
        <div className="space-y-5 p-5">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : error && goals.length === 0 ? (
        <ErrorState
          title="Couldn't load your goals"
          text={errorMessage(error)}
          onRetry={onRetry}
        />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={IconGoal}
          title="Save towards something"
          text="Pick a target, add money as you go, and Budgee shows how close you are."
          action={
            <Button size="sm" onClick={() => setDialog({ kind: 'edit' })}>
              <IconPlus aria-hidden="true" /> New goal
            </Button>
          }
        />
      ) : (
        <ul className="space-y-6 p-5">
          {goals.map((g) => {
            const p = goalProgress(g)
            return (
              <li key={g.id} className="group">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-semibold">
                    {g.name}
                  </p>
                  <div className="flex items-center gap-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
                    <IconButton
                      size="sm"
                      icon={IconEdit}
                      label={`Edit ${g.name}`}
                      onClick={() => setDialog({ kind: 'edit', goal: g })}
                    />
                    <IconButton
                      size="sm"
                      icon={IconDelete}
                      tone="danger"
                      label={`Remove ${g.name}`}
                      onClick={() => setRemoving(g)}
                    />
                  </div>
                </div>
                <Bar ratio={p.ratio} name={g.name} />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  <Money value={g.saved} plain /> of{' '}
                  <Money value={g.target} plain />
                  {' · '}
                  {hidden ? MASKED_SHARE : `${Math.round(p.ratio * 100)}%`}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {p.done
                    ? '🎉 Goal reached'
                    : p.perMonth
                      ? hidden
                        ? `By ${formatDate(g.deadline)}`
                        : `Set aside about ₹${p.perMonth.toLocaleString('en-IN')} a month to reach it by ${formatDate(g.deadline)}`
                      : g.deadline && p.daysLeft <= 0
                        ? `Target date ${formatDate(g.deadline)} has passed`
                        : null}
                </p>
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDialog({ kind: 'add', goal: g })}
                  >
                    Add money
                  </Button>
                  {g.saved > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDialog({ kind: 'withdraw', goal: g })}
                    >
                      Take out
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Modal
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        icon={IconDelete}
        title="Remove this goal?"
      >
        {removing && (
          <DeleteAlert
            name={removing.name}
            consequence="The amount you've set aside is only tracked here, so it will be forgotten."
            onCancel={() => setRemoving(null)}
            onDelete={() => {
              actions.remove(removing.id)
              setRemoving(null)
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog !== null}
        onClose={() => setDialog(null)}
        icon={IconGoal}
        title={
          dialog?.kind === 'add'
            ? `Add to ${dialog.goal.name}`
            : dialog?.kind === 'withdraw'
              ? `Take out of ${dialog.goal.name}`
              : dialog?.goal
                ? 'Edit goal'
                : 'New goal'
        }
        description={
          dialog?.kind === 'edit'
            ? 'Goals are tracked here only. They don’t change your income, expenses or balance.'
            : undefined
        }
      >
        {dialog &&
          (dialog.kind === 'edit' ? (
            <GoalForm
              key={dialog.goal?.id ?? 'new'}
              initial={dialog.goal}
              onSubmit={save}
            />
          ) : (
            <MoveForm action={dialog.kind} onSubmit={move} />
          ))}
      </Modal>
    </Card>
  )
}

export default GoalsCard
