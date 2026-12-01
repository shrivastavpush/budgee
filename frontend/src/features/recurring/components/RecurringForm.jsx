import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import Button from '@/shared/ui/Button'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'

const FREQUENCIES = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
]

const SUGGESTIONS = {
  expense: ['Bus', 'Cab', 'Rent', 'Bills', 'Subscriptions', 'EMI'],
  income: ['Salary', 'Rent received', 'Dividends'],
}

const today = () => new Date().toLocaleDateString('en-CA')

// Label above the shared sliding switch.
const Segmented = ({ label, ...props }) => (
  <div>
    <Label className="mb-2">{label}</Label>
    <SegmentedControl label={label} {...props} />
  </div>
)

// Create or edit a recurring rule. When editing, the type and start date are fixed.
const RecurringForm = ({ initial, onSubmit }) => {
  const editing = Boolean(initial)
  const [v, setV] = useState({
    type: initial?.type ?? 'expense',
    name: initial?.name ?? '',
    amount: initial?.amount ?? '',
    frequency: initial?.frequency ?? 'monthly',
    startDate: today(),
    endDate: initial?.endDate ? initial.endDate.slice(0, 10) : '',
  })
  const [saving, setSaving] = useState(false)
  const set = (k, val) => setV((s) => ({ ...s, [k]: val }))

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await onSubmit(
        editing
          ? {
              name: v.name,
              amount: v.amount,
              frequency: v.frequency,
              endDate: v.endDate || null,
            }
          : { ...v, endDate: v.endDate || undefined }
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Segmented
        label="Type"
        value={v.type}
        disabled={editing}
        onChange={(t) => set('type', t)}
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
      />

      <div>
        <Label htmlFor="rec-name" className="mb-2">
          Name
        </Label>
        <Input
          id="rec-name"
          value={v.name}
          placeholder={v.type === 'income' ? 'Salary' : 'Rent'}
          onChange={(e) => set('name', e.target.value)}
        />
        {!editing && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTIONS[v.type].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set('name', s)}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  v.name === s
                    ? 'border-primary bg-accent-soft text-primary'
                    : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="rec-amount" className="mb-2">
          Amount (₹)
        </Label>
        <Input
          id="rec-amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          value={v.amount}
          placeholder="0.00"
          onChange={(e) => set('amount', e.target.value)}
        />
      </div>

      <Segmented
        label="Repeats"
        value={v.frequency}
        onChange={(f) => set('frequency', f)}
        options={FREQUENCIES}
      />

      <div className="grid grid-cols-2 gap-3">
        {!editing && (
          <div>
            <Label htmlFor="rec-start" className="mb-2">
              Starts
            </Label>
            <Input
              id="rec-start"
              type="date"
              min={today()}
              value={v.startDate}
              onChange={(e) => set('startDate', e.target.value)}
            />
          </div>
        )}
        <div className={editing ? 'col-span-2' : undefined}>
          <Label htmlFor="rec-end" className="mb-2">
            Ends (optional)
          </Label>
          <Input
            id="rec-end"
            type="date"
            min={v.startDate}
            value={v.endDate}
            onChange={(e) => set('endDate', e.target.value)}
          />
        </div>
      </div>

      <Button type="submit" isLoading={saving}>
        {editing ? 'Save changes' : 'Add recurring'}
      </Button>
    </form>
  )
}

export default RecurringForm
