import { useMemo, useState } from 'react'
import { LuSparkles } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { haptic } from '@/shared/utils/haptics'
import { parseQuickEntry } from '@/shared/utils/quickEntry'
import { emojiFor } from '@/shared/utils/emoji'
import { Input } from '@/shared/ui/primitives/input'

const rupees = (n) =>
  `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const FIELD = { income: 'source', expense: 'category' }

// One line instead of a form: "coffee 120 yesterday", "salary 85k". Shows what it
// understood as you type; Enter saves it straight away (with the usual undo-able toast).
const QuickEntry = ({ onAdd }) => {
  const [text, setText] = useState('')
  const [forcedType, setForcedType] = useState(null)
  const parsed = useMemo(() => parseQuickEntry(text), [text])
  const type = forcedType ?? parsed.type

  const submit = async (e) => {
    e.preventDefault()
    if (!parsed.complete) {
      haptic('warning')
      return
    }
    await onAdd(type, {
      [FIELD[type]]: parsed.name,
      amount: parsed.amount,
      date: parsed.date,
    })
  }

  const chip =
    'rounded-full border border-border px-2.5 py-1 text-xs font-medium'

  return (
    <form onSubmit={submit} className="mt-5">
      <div className="relative">
        <LuSparkles
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-primary"
        />
        <Input
          aria-label="Quick entry"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setForcedType(null)
          }}
          placeholder='Type it: "coffee 120 yesterday"'
          enterKeyHint="done"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="pl-10"
        />
      </div>

      {text.trim() && (
        <div
          aria-live="polite"
          className="mt-2.5 flex flex-wrap items-center gap-1.5"
        >
          {parsed.complete ? (
            <>
              <span className={cn(chip, 'text-foreground')}>
                {emojiFor(parsed.name) ?? '•'} {parsed.name}
              </span>
              <span className={cn(chip, 'font-semibold text-foreground')}>
                {rupees(parsed.amount)}
              </span>
              <span className={cn(chip, 'text-muted-foreground')}>
                {parsed.dateLabel}
              </span>
              <button
                type="button"
                title="Tap to switch"
                onClick={() => {
                  haptic('select')
                  setForcedType(type === 'income' ? 'expense' : 'income')
                }}
                className={cn(
                  chip,
                  'cursor-pointer',
                  type === 'income'
                    ? 'border-transparent bg-[var(--income-soft)] text-[var(--income-color)]'
                    : 'border-transparent bg-[var(--expense-soft)] text-[var(--expense-color)]'
                )}
              >
                {type === 'income' ? 'Income' : 'Expense'}
              </button>
              <button
                type="submit"
                className="ml-auto cursor-pointer rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
              >
                Add
              </button>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">
              {parsed.amount
                ? 'Add what it was for, like “coffee”.'
                : 'Include an amount, like “coffee 120”.'}
            </span>
          )}
        </div>
      )}
    </form>
  )
}

export default QuickEntry
