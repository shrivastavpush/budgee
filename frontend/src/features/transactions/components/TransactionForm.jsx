import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button.jsx'
import Chip from '@/shared/ui/Chip.jsx'
import SuggestionChips from '@/shared/ui/SuggestionChips.jsx'
import { AMOUNT_TONE } from '@/shared/ui/tone.js'
import { Input } from '@/shared/ui/primitives/input'
import { TextField } from '@/shared/ui/primitives/text-field'
import { Label } from '@/shared/ui/primitives/label'
import { Select } from '@/shared/ui/primitives/select'
import { useCategoryNames, useGroupList } from '@/shared/store'
import { localDate } from '@/shared/utils/dateRange'
import { IconRepeat } from '@/shared/utils/icons'
import QuickGroup from '@/features/groups/components/QuickGroup'

// Focusing on phones opens the keyboard mid sheet-animation, which makes it jump.
const isTouch =
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: coarse)').matches

const NEW_GROUP = '__new__'

const CONFIG = {
  income: {
    field: 'source',
    label: 'Source',
    placeholder: 'Salary, freelance, etc.',
    suggestions: [
      'Salary',
      'Freelance',
      'Investments',
      'Interest',
      'Bonus',
      'Gift',
    ],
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

// One form for both income and expense, with the same field order for each.
const TransactionForm = ({
  kind,
  initialData,
  onSubmit,
  defaultGroupId = null,
}) => {
  const cfg = CONFIG[kind]
  const amountRef = useRef(null)
  // The user's own categories once loaded; the starter picks until then.
  const saved = useCategoryNames(kind)
  const picks = saved.length ? saved.slice(0, 12) : cfg.suggestions
  const groups = useGroupList()
  const [values, setValues] = useState(() => ({
    name: initialData?.[cfg.field] || '',
    amount: initialData?.amount ?? '',
    date: initialData?.date
      ? new Date(initialData.date).toISOString().split('T')[0]
      : localDate(),
    note: initialData?.note ?? '',
    groupId: initialData ? (initialData.groupId ?? '') : (defaultGroupId ?? ''),
  }))
  const [submitting, setSubmitting] = useState(false)
  const [creatingGroup, setCreatingGroup] = useState(false)
  const navigate = useNavigate()
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))

  useEffect(() => {
    if (!isTouch) amountRef.current?.focus({ preventScroll: true })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      await onSubmit({
        [cfg.field]: values.name,
        amount: values.amount,
        date: values.date,
        // Tag with the chosen trip/group; when editing, '' removes an existing tag.
        ...(values.groupId
          ? { groupId: values.groupId }
          : initialData?.groupId && { groupId: null }),
        // Editing always sends it, so emptying the field clears a saved note.
        ...((initialData || values.note.trim()) && {
          note: values.note.trim(),
        }),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const accent = AMOUNT_TONE[kind]

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <TextField
          label={cfg.label}
          id="tx-name"
          type="text"
          placeholder={cfg.placeholder}
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
        />
        <SuggestionChips
          items={picks}
          value={values.name}
          onPick={(s) => set('name', s)}
        />
      </div>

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
            ref={amountRef}
            id="tx-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={values.amount}
            onChange={(e) => set('amount', e.target.value)}
            className="h-16 pl-10 text-3xl font-semibold tabular-nums"
          />
        </div>
      </div>

      <Select
        label="Trip or group (optional)"
        id="tx-group"
        value={creatingGroup ? NEW_GROUP : values.groupId}
        onChange={(e) => {
          const v = e.target.value
          setCreatingGroup(v === NEW_GROUP)
          if (v !== NEW_GROUP) set('groupId', v)
        }}
      >
        <option value="">None</option>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
        <option value={NEW_GROUP}>+ New trip or group…</option>
      </Select>
      {creatingGroup && (
        <QuickGroup
          onCancel={() => setCreatingGroup(false)}
          onCreated={(id) => {
            set('groupId', id)
            setCreatingGroup(false)
          }}
        />
      )}

      <TextField
        label="Note (optional)"
        id="tx-note"
        type="text"
        maxLength={200}
        placeholder="Dinner with Asha"
        value={values.note}
        onChange={(e) => set('note', e.target.value)}
      />

      <div>
        <div className="flex items-center gap-2">
          <TextField
            label="Date"
            id="tx-date"
            type="date"
            value={values.date}
            onChange={(e) => set('date', e.target.value)}
            className="flex-1"
          />
          <Chip
            active={values.date === localDate()}
            onClick={() => set('date', localDate())}
          >
            Today
          </Chip>
          <Chip
            active={values.date === localDate(-1)}
            onClick={() => set('date', localDate(-1))}
          >
            Yesterday
          </Chip>
        </div>
      </div>

      <Button type="submit" isLoading={submitting}>
        {initialData ? 'Save changes' : `Add ${kind}`}
      </Button>
      {initialData && (
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={() =>
            // Opens the Recurring form filled from this entry; it counts as the first one.
            navigate('/recurring', {
              state: {
                prefill: {
                  type: kind,
                  name: values.name,
                  amount: values.amount,
                  note: values.note.trim(),
                  startDate: values.date,
                  alreadyRecorded: true,
                },
              },
            })
          }
        >
          <IconRepeat aria-hidden="true" /> Make recurring
        </Button>
      )}
    </form>
  )
}

export default TransactionForm
