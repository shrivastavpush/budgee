import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconCheck } from '@/shared/utils/icons'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { storage } from '@/shared/utils/safeStorage'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/primitives/button'
import { Card } from '@/shared/ui/primitives/card'
import CardHeading from '@/shared/ui/CardHeading'

const scrollTo = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

// A short "get started" list that ticks itself off from what the user has already set up.
// Hides for good once everything is done, or when dismissed (per account, on this device).
const GetStarted = ({ done, onAdd }) => {
  const { user } = useContext(UserContext)
  const navigate = useNavigate()
  const dismissKey = `budgee-get-started-${user?._id}`
  const [dismissed, setDismissed] = useState(() =>
    Boolean(storage.get(dismissKey))
  )

  const steps = [
    {
      key: 'transaction',
      label: 'Add your first transaction',
      action: 'Add',
      run: onAdd,
    },
    {
      key: 'budget',
      label: 'Set a monthly budget',
      action: 'Set',
      run: () => scrollTo('budgets'),
    },
    {
      key: 'recurring',
      label: 'Schedule rent, salary or a subscription',
      action: 'Open',
      run: () => navigate('/recurring'),
    },
    {
      key: 'goal',
      label: 'Create a savings goal',
      action: 'Create',
      run: () => scrollTo('goals'),
    },
  ]
  const finished = steps.filter((s) => done[s.key]).length
  if (dismissed || finished === steps.length) return null

  const dismiss = () => {
    storage.set(dismissKey, '1')
    setDismissed(true)
  }

  return (
    <Card data-card>
      <CardHeading
        title="Get started"
        description={`${finished} of ${steps.length} done`}
        action={
          <Button size="sm" variant="ghost" onClick={dismiss}>
            Dismiss
          </Button>
        }
      />
      <ul className="divide-y divide-border/60 px-5 pb-2">
        {steps.map((s) => (
          <li key={s.key} className="flex items-center gap-3 py-3 text-sm">
            <span
              aria-hidden="true"
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border',
                done[s.key]
                  ? 'border-transparent bg-[var(--income-color)] text-primary-foreground'
                  : 'border-outline-variant'
              )}
            >
              {done[s.key] && <IconCheck className="text-sm" />}
            </span>
            <span
              className={cn(
                'min-w-0 flex-1',
                done[s.key] && 'text-muted-foreground line-through'
              )}
            >
              {s.label}
              <span className="sr-only">
                {done[s.key] ? ' (done)' : ' (to do)'}
              </span>
            </span>
            {!done[s.key] && (
              <Button size="sm" variant="outline" onClick={s.run}>
                {s.action}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default GetStarted
