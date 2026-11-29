import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import Button from './Button'
import EmojiPickerPopup from './EmojiPickerPopup'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'

const CONFIG = {
  income: {
    field: 'source',
    label: 'Source',
    placeholder: 'Salary, freelance, etc.',
    suggestions: ['Salary', 'Freelance', 'Investments', 'Bonus', 'Gift'],
  },
  expense: {
    field: 'category',
    label: 'Category',
    placeholder: 'Food, rent, travel, etc.',
    suggestions: [
      'Food',
      'Groceries',
      'Rent',
      'Travel',
      'Bills',
      'Shopping',
      'Health',
      'Entertainment',
    ],
  },
}

// Local (not UTC) YYYY-MM-DD for <input type="date">.
const dayString = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-CA')
}

const Chip = ({ active, ...props }) => (
  <button
    type="button"
    className={cn(
      'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
      active
        ? 'border-primary bg-accent-soft text-primary'
        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
    )}
    {...props}
  />
)

// One form for both income and expense: big amount first, quick picks for the rest.
const TransactionForm = ({ kind, initialData, onSubmit }) => {
  const cfg = CONFIG[kind]
  const [values, setValues] = useState(() => ({
    name: initialData?.[cfg.field] || '',
    amount: initialData?.amount ?? '',
    date: initialData?.date
      ? new Date(initialData.date).toISOString().split('T')[0]
      : dayString(),
    icon: initialData?.icon || '',
  }))
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      await onSubmit({
        [cfg.field]: values.name,
        amount: values.amount,
        date: values.date,
        icon: values.icon,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const accent =
    kind === 'income'
      ? 'text-[var(--income-color)]'
      : 'text-[var(--expense-color)]'

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <Label htmlFor="tx-amount" className="mb-2">
          Amount
        </Label>
        <div className="relative">
          <span
            className={cn(
              'pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-2xl font-semibold',
              accent
            )}
          >
            ₹
          </span>
          <Input
            id="tx-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            autoFocus
            value={values.amount}
            onChange={(e) => set('amount', e.target.value)}
            className="h-16 pl-10 text-3xl font-semibold tabular-nums"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="tx-name" className="mb-2">
          {cfg.label}
        </Label>
        <Input
          id="tx-name"
          type="text"
          placeholder={cfg.placeholder}
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {cfg.suggestions.map((s) => (
            <Chip
              key={s}
              active={values.name === s}
              onClick={() => set('name', s)}
            >
              {s}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="tx-date" className="mb-2">
          Date
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id="tx-date"
            type="date"
            value={values.date}
            onChange={(e) => set('date', e.target.value)}
            className="flex-1"
          />
          <Chip
            active={values.date === dayString()}
            onClick={() => set('date', dayString())}
          >
            Today
          </Chip>
          <Chip
            active={values.date === dayString(-1)}
            onClick={() => set('date', dayString(-1))}
          >
            Yesterday
          </Chip>
        </div>
      </div>

      <div>
        <Label className="mb-2">Icon (optional)</Label>
        <EmojiPickerPopup
          icon={values.icon}
          onSelect={(icon) => set('icon', icon)}
        />
      </div>

      <Button type="submit" isLoading={submitting} className="h-12">
        {initialData ? 'Save changes' : `Add ${kind}`}
      </Button>
    </form>
  )
}

export default TransactionForm
