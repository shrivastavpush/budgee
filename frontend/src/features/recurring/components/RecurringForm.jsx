import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import Button from '@/shared/ui/Button'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import { useCategoryNames, useGroupList } from '@/shared/store'
import { TextField } from '@/shared/ui/primitives/text-field'
import { Label } from '@/shared/ui/primitives/label'
import SwitchRow from '@/shared/ui/SwitchRow'
import { notify } from '@/shared/utils/notify'
import { amountProblem } from '@/shared/utils/validation'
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
const RecurringForm = ({ initial, prefill, onSubmit }) => {
  const editing = Boolean(initial)
  const [v, setV] = useState({
    type: initial?.type ?? prefill?.type ?? 'expense',
    name: initial?.name ?? prefill?.name ?? '',
    note: initial?.note ?? prefill?.note ?? '',
    amount: initial?.amount ?? prefill?.amount ?? '',
    frequency: initial?.frequency ?? 'monthly',
    startDate: prefill?.startDate ?? localDate(),
    endDate: initial?.endDate ? initial.endDate.slice(0, 10) : '',
    groupId: initial?.groupId ?? prefill?.groupId ?? '',
  })
  // A past start can also add the entries since then.
  const [backfill, setBackfill] = useState(true)
  const [saving, setSaving] = useState(false)
  const past = !editing && v.startDate < localDate()
  const fromEntry = Boolean(prefill?.alreadyRecorded)
  const set = (k, val) => setV((s) => ({ ...s, [k]: val }))
  // Your own categories (or sources) for this type; starter names until you have some.
  const trips = useGroupList()
  const saved = useCategoryNames(v.type)
  const names = saved.length ? saved : SUGGESTIONS[v.type]

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    if (!v.name.trim())
      return notify.error(
        v.type === 'income' ? 'Choose a source' : 'Choose a category'
      )
    const amountIssue = amountProblem(v.amount)
    if (amountIssue) return notify.error(amountIssue)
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
              groupId: v.groupId || null,
            }
          : {
              ...v,
              groupId: v.groupId || undefined,
              ...(v.note.trim() && { note: v.note.trim() }),
              endDate: v.endDate || undefined,
              ...(past && (backfill ? { backfill: true } : { skipPast: true })),
              ...(fromEntry && { alreadyRecorded: true }),
            }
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

      <SearchableSelect
        label={v.type === 'income' ? 'Source' : 'Category'}
        id="rec-name"
        value={v.name}
        options={names.map((name) => ({ value: name, label: name }))}
        onChange={(name) => set('name', name)}
        placeholder={v.type === 'income' ? 'Salary' : 'Rent'}
        allowCustomValue
        noResultsText={`No matching ${v.type === 'income' ? 'sources' : 'categories'}`}
      />

      <div className={cn('grid gap-3', !editing && 'grid-cols-2')}>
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
        {!editing && (
          <TextField
            label={fromEntry ? 'First entry' : 'Starts'}
            id="rec-start"
            type="date"
            // The date belongs to the entry this rule was made from.
            disabled={fromEntry}
            value={v.startDate}
            onChange={(e) => set('startDate', e.target.value)}
          />
        )}
      </div>

      {past && (
        <SwitchRow
          title="Add the entries since then"
          description={
            backfill
              ? fromEntry
                ? 'This entry counts as the first; later ones up to today are added.'
                : 'Every occurrence from the start date up to today is added.'
              : 'Nothing is added for past dates; it starts from the next one.'
          }
          checked={backfill}
          onCheckedChange={setBackfill}
        />
      )}

      <TextField
        label="Note (optional)"
        id="rec-note"
        type="text"
        maxLength={200}
        placeholder="Monthly rent for apartment"
        value={v.note}
        onChange={(e) => set('note', e.target.value)}
      />

      {trips.length > 0 && (
        <SearchableSelect
          label="Trip or group (optional)"
          id="rec-group"
          searchable={trips.length > 6}
          value={v.groupId}
          options={[
            { value: '', label: 'None' },
            ...trips.map((g) => ({ value: String(g.id), label: g.name })),
          ]}
          onChange={(groupId) => set('groupId', groupId)}
          noResultsText="No matching trips or groups"
        />
      )}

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
