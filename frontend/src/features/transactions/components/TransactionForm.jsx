import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { keys } from '@/shared/query'
import { findDuplicate } from '../duplicates'
import { kindOfRow } from '../kinds'
import { hasDuplicate } from '../queries'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button.jsx'
import Chip from '@/shared/ui/Chip.jsx'
import { AMOUNT_TONE } from '@/shared/ui/tone.js'
import { amountProblem } from '@/shared/utils/validation.js'
import { notify } from '@/shared/utils/notify.js'
import { Input } from '@/shared/ui/primitives/input'
import { TextField } from '@/shared/ui/primitives/text-field'
import { Label } from '@/shared/ui/primitives/label'
import { useCategoryNames, useGroupList } from '@/shared/store'
import { useGroups } from '@/features/groups/hooks/useGroups'
import { useRecentAmounts } from '../hooks/useRecentAmounts'
import { useFrequentEntries } from '../hooks/useFrequentEntries'
import { formatINRWhole } from '@/shared/utils/helper'
import { localDate } from '@/shared/utils/dateRange'
import { IconRepeat } from '@/shared/utils/icons'
import QuickGroup from '@/features/groups/components/QuickGroup'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/primitives/accordion'

// Focusing on phones opens the keyboard mid sheet-animation, which makes it jump.
const isTouch =
  typeof window !== 'undefined' &&
  window.matchMedia('(pointer: coarse)').matches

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
  prefill = null, // from a link or the share sheet; ignored when editing
}) => {
  const cfg = CONFIG[kind]
  const amountRef = useRef(null)
  const saved = useCategoryNames(kind)
  const options = saved.length ? saved : cfg.suggestions
  const groups = useGroupList()
  const { create: createGroup } = useGroups()
  const [values, setValues] = useState(() => ({
    name: initialData?.[cfg.field] || prefill?.name || '',
    amount: initialData?.amount ?? prefill?.amount ?? '',
    date: initialData?.date
      ? new Date(initialData.date).toISOString().split('T')[0]
      : localDate(),
    note: initialData?.note ?? prefill?.note ?? '',
    groupId: initialData ? (initialData.groupId ?? '') : (defaultGroupId ?? ''),
  }))
  const [detailsOpen, setDetailsOpen] = useState(() =>
    Boolean(
      initialData?.groupId ||
      defaultGroupId ||
      initialData?.note?.trim() ||
      prefill?.note?.trim()
    )
  )
  const [submitting, setSubmitting] = useState(false)
  const qc = useQueryClient()
  // The matching saved entry, once found; a second tap on "Add anyway" goes through.
  const [duplicate, setDuplicate] = useState(null)
  const [creatingGroup, setCreatingGroup] = useState(false)
  const [newGroup, setNewGroup] = useState({ name: '', kind: 'trip' })
  const frequent = useFrequentEntries(
    kind,
    !initialData && !values.name && !values.amount
  )
  const recent = useRecentAmounts(kind, initialData ? '' : values.name)
  const navigate = useNavigate()
  const set = (key, value) => {
    setDuplicate(null)
    setValues((v) => ({ ...v, [key]: value }))
  }

  useEffect(() => {
    if (!isTouch) amountRef.current?.focus({ preventScroll: true })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    if (!initialData && !duplicate) {
      const rows = qc
        .getQueriesData({ queryKey: keys.txLists })
        .flatMap(([, d]) => d?.pages?.flatMap((p) => p.items) ?? [])
        .filter((r) => kindOfRow(r) === kind)
      // Loaded rows first (instant, offline); then the whole history on the server.
      setSubmitting(true)
      const found =
        findDuplicate(rows, values) ||
        ((await hasDuplicate(kind, values)) ? values : null)
      if (found) {
        setSubmitting(false)
        setDuplicate(found)
        return
      }
    }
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
  const hasDetails = Boolean(
    values.groupId || values.note.trim() || creatingGroup
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {frequent.length > 0 && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Your usual entries"
        >
          {frequent.map((e) => (
            <Chip
              key={`${e.name}|${e.amount}`}
              onClick={() =>
                setValues((v) => ({
                  ...v,
                  name: e.name,
                  amount: String(e.amount),
                }))
              }
            >
              {e.name} · {formatINRWhole(e.amount)}
            </Chip>
          ))}
        </div>
      )}
      <div>
        <SearchableSelect
          label={cfg.label}
          id="tx-name"
          value={values.name}
          options={options.map((option) => ({
            value: option,
            label: option,
          }))}
          onChange={(name) => set('name', name)}
          placeholder={cfg.placeholder}
          allowCustomValue
          noResultsText={`No matching ${cfg.plural}`}
        />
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
            className="h-20 pl-11 font-display text-4xl sm:text-4xl font-bold tracking-tight tabular-nums"
          />
        </div>
        {recent.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {recent.map((amount) => (
              <Chip
                key={amount}
                active={Number(values.amount) === amount}
                onClick={() => set('amount', String(amount))}
              >
                {formatINRWhole(amount)}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TextField
          label="Date"
          id="tx-date"
          type="date"
          value={values.date}
          onChange={(e) => set('date', e.target.value)}
          className="min-w-0 flex-1"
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

      <Accordion
        type="single"
        collapsible
        value={detailsOpen ? 'transaction-details' : ''}
        onValueChange={(value) =>
          setDetailsOpen(value === 'transaction-details')
        }
      >
        <AccordionItem
          value="transaction-details"
          className="rounded-control border border-border/60 bg-surface shadow-none"
        >
          <AccordionTrigger className="rounded-control px-4 py-3 text-sm">
            <span className="flex flex-col items-start gap-0.5">
              <span>{hasDetails ? 'Details added' : 'Add details'}</span>
              <span className="text-xs font-normal text-muted-foreground">
                Trip or group, note (optional)
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="space-y-5">
              <SearchableSelect
                label="Trip or group (optional)"
                id="tx-group"
                value={values.groupId}
                options={[
                  { value: '', label: 'None' },
                  ...groups.map((group) => ({
                    value: String(group.id),
                    label: group.name,
                  })),
                ]}
                onChange={(groupId) => {
                  setCreatingGroup(false)
                  set('groupId', groupId)
                }}
                placeholder="Choose a trip or group"
                noResultsText="No matching trips or groups"
                addLabel="+ New trip or group…"
                onAdd={() => {
                  setCreatingGroup(true)
                  setNewGroup({ name: '', kind: 'trip' })
                }}
              />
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
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {duplicate && (
        <p
          role="alert"
          className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-foreground"
        >
          You already have this {kind} for the same day. Add it again only if
          it's a separate one.
        </p>
      )}
      <Button type="submit" isLoading={submitting}>
        {initialData
          ? 'Save changes'
          : duplicate
            ? 'Add anyway'
            : `Add ${kind}`}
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
                  groupId: values.groupId || undefined,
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
