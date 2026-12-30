import { useCallback, useEffect, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/motion'
import Money from '@/shared/ui/Money'
import ErrorState from '@/shared/ui/ErrorState'
import { Skeleton } from '@/shared/ui/primitives/skeleton'
import { errorMessage } from '@/shared/api'
import { useCategoryNames } from '@/shared/store'
import { useAddTransaction } from '@/features/transactions/hooks/useAddTransaction'
import { notify } from '@/shared/utils/notify'
import { localDate } from '@/shared/utils/dateRange'
import { IconBackspace, IconCheck } from '@/shared/utils/icons'
import { storage } from '@/shared/utils/safeStorage.js'
import { useAllowance } from '../hooks/useAllowance'
import BudgetSheet from '../components/BudgetSheet'
import { pressKey } from '../keypad'

const LAST_CATEGORY = 'budgee-simple-category'
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']

// The top pill: what's left to spend today, as a bar that drains through the day.
const AllowancePill = ({ allowance, onOpen }) => {
  const set = allowance?.configured
  const active = set && allowance.state === 'active'
  const limit = allowance?.todayLimit ?? 0
  const left = allowance?.todayLeft ?? 0
  const share = active && limit > 0 ? Math.min(Math.max(left / limit, 0), 1) : 0
  const over = active && left < 0

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open budget"
      className="relative flex h-14 w-full cursor-pointer items-center justify-between overflow-hidden rounded-full bg-surface-container px-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-primary/20 transition-[width] duration-500"
        style={{ width: `${share * 100}%` }}
      />
      <span className="relative text-sm font-medium">
        {!set
          ? 'Set a budget'
          : allowance.state === 'ended'
            ? 'Budget ended'
            : allowance.state === 'upcoming'
              ? 'Budget starts soon'
              : over
                ? 'Over today'
                : 'For today'}
      </span>
      {active && (
        <span
          className={cn(
            'relative text-xl font-semibold',
            over && 'text-[var(--expense-color)]'
          )}
        >
          <Money value={Math.abs(left)} plain />
        </span>
      )}
    </button>
  )
}

const Today = () => {
  const { allowance, loading, error, refetch, save, clear } = useAllowance()
  const addExpense = useAddTransaction('expense')
  const categories = useCategoryNames('expense')
  const [amount, setAmount] = useState('')
  const [picked, setPicked] = useState(() => storage.get(LAST_CATEGORY) ?? '')
  const [sheet, setSheet] = useState(false)

  const category = categories.includes(picked)
    ? picked
    : (categories[0] ?? 'Other')

  const press = (key) => {
    haptic('tick')
    setAmount((a) => pressKey(a, key))
  }

  const submit = useCallback(async () => {
    if (!(Number(amount) > 0)) {
      notify.error('Enter an amount')
      return
    }
    haptic('light')
    const ok = await addExpense({ category, amount, date: localDate() })
    if (ok) {
      storage.set(LAST_CATEGORY, category)
      setAmount('')
    }
  }, [amount, category, addExpense])

  // Hardware keyboard: digits, "." and Backspace type; Enter adds.
  useEffect(() => {
    const onKey = (e) => {
      if (sheet || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target.closest?.('input,textarea,select,button,[role="dialog"]'))
        return
      if (/^[0-9.]$/.test(e.key)) setAmount((a) => pressKey(a, e.key))
      else if (e.key === 'Backspace') setAmount((a) => pressKey(a, 'back'))
      else if (e.key === 'Enter') submit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, submit])

  if (error)
    return (
      <ErrorState
        title="Couldn't load your budget"
        text={errorMessage(error)}
        onRetry={refetch}
      />
    )

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      {loading ? (
        <Skeleton className="h-14 w-full rounded-full" />
      ) : (
        <AllowancePill allowance={allowance} onOpen={() => setSheet(true)} />
      )}
      {allowance?.configured && allowance.state === 'active' && (
        <p className="px-2 text-center text-xs text-muted-foreground">
          <Money value={allowance.left} plain /> left of{' '}
          <Money value={allowance.budget} plain /> · {allowance.daysLeft}{' '}
          {allowance.daysLeft === 1 ? 'day' : 'days'} to go
        </p>
      )}

      <div
        className="flex min-h-28 items-end justify-end px-2 pb-2 font-display font-bold tracking-tight"
        aria-live="polite"
      >
        <span
          className={cn(
            'text-7xl leading-none',
            !amount && 'text-muted-foreground/40'
          )}
        >
          <span className="mr-2 text-5xl font-semibold opacity-70">₹</span>
          {amount || '0'}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Category"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {(categories.length ? categories : ['Other']).map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={name === category}
            onClick={() => setPicked(name)}
            className={cn(
              'min-h-10 shrink-0 cursor-pointer rounded-full px-4 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
              name === category
                ? 'bg-foreground text-background'
                : 'bg-surface-container text-foreground'
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === 'back' ? 'Delete' : key === '.' ? 'Point' : key}
            onClick={() => press(key)}
            className="flex h-14 cursor-pointer items-center justify-center rounded-full bg-surface-container text-2xl font-medium outline-none select-none active:bg-surface-high focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {key === 'back' ? <IconBackspace aria-hidden="true" /> : key}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={submit}
        className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground shadow-accent outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IconCheck aria-hidden="true" /> Add to {category}
      </button>

      <BudgetSheet
        open={sheet}
        onClose={() => setSheet(false)}
        allowance={allowance}
        onSave={save}
        onClear={clear}
      />
    </div>
  )
}

export default Today
