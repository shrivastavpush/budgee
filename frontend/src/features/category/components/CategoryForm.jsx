import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'
import { IconCheck } from '@/shared/utils/icons'
import { useDevice } from '@/app/device/DeviceContext'
import ItemIcon from '@/shared/ui/ItemIcon'
import { CATEGORY_COLORS, categoryTint } from '@/shared/utils/categoryStyle'

const optionClass = (active) =>
  cn(
    'flex size-10 cursor-pointer items-center justify-center rounded-control border text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
    active ? 'border-primary bg-accent-soft' : 'border-border hover:bg-muted'
  )

// Create or edit one category: name and colour. Colour is optional; "Auto"
// lets the app derive it (and the emoji) from the name.
const CategoryForm = ({ initial, onSubmit }) => {
  const { isTouch } = useDevice()
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState(initial?.color ?? null)
  const icon = initial?.icon ?? null // emoji is derived from the name unless one was already set
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await onSubmit({ name: name.trim(), color, icon })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <Label htmlFor="category-name" className="mb-2">
          Name
        </Label>
        <div className="flex items-center gap-3">
          <ItemIcon name={name || '?'} className="size-12 text-2xl" />
          <Input
            id="category-name"
            autoFocus={!isTouch}
            maxLength={100}
            placeholder="Groceries, Rent, Salary…"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Colour</p>
        <div
          role="radiogroup"
          aria-label="Colour"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={color === null}
            onClick={() => setColor(null)}
            className={cn(optionClass(color === null), 'w-auto px-3 text-sm')}
          >
            Auto
          </button>
          {CATEGORY_COLORS.map(({ token }) => (
            <button
              key={token}
              type="button"
              role="radio"
              aria-checked={color === token}
              aria-label={token}
              onClick={() => setColor(token)}
              className={optionClass(color === token)}
            >
              <span
                className="flex size-6 items-center justify-center rounded-full text-xs text-white"
                style={{ background: categoryTint(token) }}
              >
                {color === token && <IconCheck aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Button type="submit" isLoading={saving} disabled={!name.trim()}>
        {initial ? 'Save changes' : 'Add category'}
      </Button>
    </form>
  )
}

export default CategoryForm
