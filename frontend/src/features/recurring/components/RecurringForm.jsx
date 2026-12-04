import { useState } from 'react'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import Button from '@/shared/ui/Button'
import SuggestionChips from '@/shared/ui/SuggestionChips'
import { TextField } from '@/shared/ui/primitives/text-field'
import { Label } from '@/shared/ui/primitives/label'
import { localDate } from '@/shared/utils/dateRange'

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
    note: initial?.note ?? '',
    amount: initial?.amount ?? '',
    frequency: initial?.frequency ?? 'monthly',
    startDate: localDate(),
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
              note: v.note.trim(),
              amount: v.amount,
              frequency: v.frequency,
              endDate: v.endDate || null,
            }
          : {
              ...v,
              ...(v.note.trim() && { note: v.note.trim() }),
              endDate: v.endDate || undefined,
            }
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <TextField
          label="Name"
          id="rec-name"
          value={v.name}
          placeholder={v.type === 'income' ? 'Salary' : 'Rent'}
          onChange={(e) => set('name', e.target.value)}
        />
        {!editing && (
          <SuggestionChips
            items={SUGGESTIONS[v.type]}
            value={v.name}
            onPick={(s) => set('name', s)}
          />
        )}
      </div>

      <div>
        <TextField
          label="Amount (₹)"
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

      <TextField
        label="Note (optional)"
        id="rec-note"
        type="text"
        maxLength={200}
        placeholder="Monthly rent for apartment"
        value={v.note}
        onChange={(e) => set('note', e.target.value)}
      />

      {!editing && (
        <TextField
          label="Starts"
          id="rec-start"
          type="date"
          min={localDate()}
          value={v.startDate}
          onChange={(e) => set('startDate', e.target.value)}
        />
      )}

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

      <Segmented
        label="Repeats"
        value={v.frequency}
        onChange={(f) => set('frequency', f)}
        options={FREQUENCIES}
      />

      <TextField
        label="Ends (optional)"
        id="rec-end"
        type="date"
        min={v.startDate}
        value={v.endDate}
        onChange={(e) => set('endDate', e.target.value)}
      />

      <Button type="submit" isLoading={saving}>
        {editing ? 'Save changes' : 'Add recurring'}
      </Button>
    </form>
  )
}

export default RecurringForm
