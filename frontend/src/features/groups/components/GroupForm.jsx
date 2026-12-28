import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { TextField } from '@/shared/ui/primitives/text-field'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/primitives/radio-group'
import { IconCheck } from '@/shared/utils/icons'
import { useDevice } from '@/app/device/DeviceContext'
import { CATEGORY_COLORS, categoryTint } from '@/shared/utils/categoryStyle'
import GroupIcon from './GroupIcon'

const KINDS = [
  { value: 'trip', label: 'Trip' },
  { value: 'group', label: 'Group' },
]
const EMOJIS = ['🏖️', '✈️', '🏔️', '🚗', '🏠', '🎉', '💍', '🍽️', '🎓', '🛍️']

const optionClass = (active) =>
  cn(
    'flex size-10 cursor-pointer items-center justify-center rounded-control border text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
    active ? 'border-primary bg-accent-soft' : 'border-border hover:bg-muted'
  )

const day = (value) => (value ? String(value).slice(0, 10) : '')

// Create or edit a trip or group: name, kind, optional dates, emoji and colour.
const GroupForm = ({ initial, onSubmit }) => {
  const { isTouch } = useDevice()
  const [values, setValues] = useState(() => ({
    name: initial?.name ?? '',
    kind: initial?.kind ?? 'trip',
    icon: initial?.icon ?? null,
    color: initial?.color ?? null,
    startDate: day(initial?.startDate),
    endDate: day(initial?.endDate),
  }))
  const [saving, setSaving] = useState(false)
  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }))
  const badDates =
    values.startDate && values.endDate && values.startDate > values.endDate

  const submit = async (e) => {
    e.preventDefault()
    if (saving || badDates) return
    setSaving(true)
    try {
      await onSubmit({
        name: values.name.trim(),
        kind: values.kind,
        icon: values.icon,
        color: values.color,
        startDate: values.startDate || null,
        endDate: values.endDate || null,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center gap-3">
        <GroupIcon
          size="lg"
          group={{
            name: values.name,
            kind: values.kind,
            icon: values.icon,
            color: values.color,
          }}
        />
        <TextField
          label="Name"
          className="flex-1"
          id="group-name"
          autoFocus={!isTouch}
          maxLength={60}
          placeholder="Goa trip, Flat, Wedding…"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
        />
      </div>

      <SegmentedControl
        label="Kind"
        options={KINDS}
        value={values.kind}
        onChange={(kind) => set('kind', kind)}
      />

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="From (optional)"
          id="group-start"
          type="date"
          value={values.startDate}
          onChange={(e) => set('startDate', e.target.value)}
        />
        <TextField
          label="Until (optional)"
          id="group-end"
          type="date"
          min={values.startDate || undefined}
          value={values.endDate}
          onChange={(e) => set('endDate', e.target.value)}
        />
      </div>
      {badDates && (
        <p role="alert" className="-mt-3 text-xs text-destructive">
          End date can't be before the start date.
        </p>
      )}

      <div>
        <p className="mb-2 text-sm font-medium">Emoji</p>
        <RadioGroup
          value={values.icon ?? 'auto'}
          onValueChange={(value) =>
            set('icon', value === 'auto' ? null : value)
          }
          orientation="horizontal"
          aria-label="Emoji"
          className="flex flex-wrap gap-2"
        >
          <RadioGroupItem
            value="auto"
            className={cn(
              optionClass(values.icon === null),
              'w-auto px-3 text-sm'
            )}
          >
            Auto
          </RadioGroupItem>
          {EMOJIS.map((emoji) => (
            <RadioGroupItem
              key={emoji}
              value={emoji}
              aria-label={emoji}
              className={optionClass(values.icon === emoji)}
            >
              {emoji}
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Colour</p>
        <RadioGroup
          value={values.color ?? 'auto'}
          onValueChange={(value) =>
            set('color', value === 'auto' ? null : value)
          }
          orientation="horizontal"
          aria-label="Colour"
          className="flex flex-wrap gap-2"
        >
          <RadioGroupItem
            value="auto"
            className={cn(
              optionClass(values.color === null),
              'w-auto px-3 text-sm'
            )}
          >
            Auto
          </RadioGroupItem>
          {CATEGORY_COLORS.map(({ token }) => (
            <RadioGroupItem
              key={token}
              value={token}
              aria-label={token}
              className={optionClass(values.color === token)}
            >
              <span
                className="flex size-6 items-center justify-center rounded-full text-xs text-primary-foreground"
                style={{ background: categoryTint(token) }}
              >
                {values.color === token && <IconCheck aria-hidden="true" />}
              </span>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </div>

      <Button
        type="submit"
        isLoading={saving}
        disabled={!values.name.trim() || badDates}
      >
        {initial ? 'Save changes' : `Create ${values.kind}`}
      </Button>
    </form>
  )
}

export default GroupForm
