import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button.jsx'
import Chip from '@/shared/ui/Chip.jsx'
import { AMOUNT_TONE } from '@/shared/ui/tone.js'
import { amountProblem } from '@/shared/utils/validation.js'
import { notify } from '@/shared/utils/notify.js'
import { Input } from '@/shared/ui/primitives/input'
import { TextField } from '@/shared/ui/primitives/text-field'
import { Label } from '@/shared/ui/primitives/label'
import { Select } from '@/shared/ui/primitives/select'
import { useCategoryNames, useGroupList } from '@/shared/store'
import { useGroups } from '@/features/groups/hooks/useGroups'
import { localDate } from '@/shared/utils/dateRange'
import { IconCheck, IconRepeat } from '@/shared/utils/icons'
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
    plural: 'sources',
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
    plural: 'categories',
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
  const pickerId = useId()
  const saved = useCategoryNames(kind)
  const options = saved.length ? saved : cfg.suggestions
  const groups = useGroupList()
  const { create: createGroup } = useGroups()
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
  const [newGroup, setNewGroup] = useState({ name: '', kind: 'trip' })
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState(-1)
  const navigate = useNavigate()
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))
  const matches = options.filter((option) =>
    option.toLowerCase().includes(values.name.trim().toLowerCase())
  )
  const listboxId = `tx-options-${pickerId}`

  useEffect(() => {
    if (!isTouch) amountRef.current?.focus({ preventScroll: true })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const payload = {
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
      }

      if (creatingGroup) {
        if (
          !values.name.trim() ||
          amountProblem(values.amount) ||
          !values.date
        ) {
          await onSubmit(payload)
          return
        }

        const created = await createGroup(
          { name: newGroup.name.trim(), kind: newGroup.kind },
          { quietSuccess: true }
        )
        if (!created) return
        const groupId = created.data?.id
        if (!groupId) {
          notify.error("Couldn't create the trip or group")
          return
        }
        set('groupId', groupId)
        setCreatingGroup(false)
        payload.groupId = groupId
      }

      await onSubmit(payload)
    } finally {
      setSubmitting(false)
    }
  }

  const accent = AMOUNT_TONE[kind]

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <div
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget))
              setCategoryOpen(false)
          }}
        >
          <TextField
            label={cfg.label}
            id="tx-name"
            type="text"
            placeholder={cfg.placeholder}
            value={values.name}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={categoryOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              categoryOpen && matches[activeCategory]
                ? `${listboxId}-option-${activeCategory}`
                : undefined
            }
            onFocus={() => {
              setCategoryOpen(true)
              const selected = matches.findIndex(
                (option) =>
                  option.toLowerCase() === values.name.trim().toLowerCase()
              )
              setActiveCategory(
                selected >= 0 ? selected : matches.length ? 0 : -1
              )
            }}
            onChange={(e) => {
              set('name', e.target.value)
              setCategoryOpen(true)
              setActiveCategory(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setCategoryOpen(true)
                setActiveCategory((active) =>
                  matches.length ? (active + 1) % matches.length : -1
                )
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setCategoryOpen(true)
                setActiveCategory((active) =>
                  matches.length
                    ? active < 0
                      ? matches.length - 1
                      : (active - 1 + matches.length) % matches.length
                    : -1
                )
              } else if (
                e.key === 'Enter' &&
                categoryOpen &&
                matches[activeCategory]
              ) {
                e.preventDefault()
                set('name', matches[activeCategory])
                setCategoryOpen(false)
              } else if (e.key === 'Escape' && categoryOpen) {
                e.preventDefault()
                e.stopPropagation()
                setCategoryOpen(false)
              }
            }}
          />

          {categoryOpen && (
            <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-control border border-border bg-card shadow-float">
              <div
                id={listboxId}
                role="listbox"
                aria-label={cfg.label}
                className="max-h-52 overflow-y-auto p-1"
              >
                {matches.length ? (
                  matches.map((option, index) => {
                    const selected =
                      values.name.toLowerCase() === option.toLowerCase()
                    return (
                      <div
                        key={option}
                        id={`${listboxId}-option-${index}`}
                        role="option"
                        aria-selected={selected}
                        onPointerDown={(e) => e.preventDefault()}
                        onClick={() => {
                          set('name', option)
                          setActiveCategory(index)
                          setCategoryOpen(false)
                        }}
                        className={cn(
                          'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 text-sm',
                          activeCategory === index
                            ? 'bg-accent-soft text-foreground'
                            : 'text-foreground hover:bg-muted'
                        )}
                      >
                        <span className="truncate">{option}</span>
                        {selected && (
                          <IconCheck
                            aria-hidden="true"
                            className="shrink-0 text-primary"
                          />
                        )}
                      </div>
                    )
                  })
                ) : (
                  <p className="px-3 py-3 text-sm text-muted-foreground">
                    No matching {cfg.plural}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
        {values.name.trim() &&
          !saved.some(
            (option) =>
              option.toLowerCase() === values.name.trim().toLowerCase()
          ) && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              This {cfg.label.toLowerCase()} will be saved with the transaction.
            </p>
          )}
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
          if (v === NEW_GROUP) {
            setCreatingGroup(true)
            setNewGroup({ name: '', kind: 'trip' })
          } else {
            setCreatingGroup(false)
            set('groupId', v)
          }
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
          name={newGroup.name}
          kind={newGroup.kind}
          onNameChange={(name) =>
            setNewGroup((current) => ({ ...current, name }))
          }
          onKindChange={(kind) =>
            setNewGroup((current) => ({ ...current, kind }))
          }
          onCancel={() => setCreatingGroup(false)}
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
