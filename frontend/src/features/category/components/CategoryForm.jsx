import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'
import ItemIcon from '@/shared/ui/ItemIcon'
import {
  CATEGORY_COLORS,
  CATEGORY_EMOJI,
  categoryTint,
} from '@/shared/utils/categoryStyle'

const optionClass = (active) =>
  cn(
    'flex size-10 cursor-pointer items-center justify-center rounded-control border text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
    active ? 'border-primary bg-accent-soft' : 'border-border hover:bg-muted'
  )

// Create or edit one category: name, colour and emoji. Colour and emoji are optional;
// "Auto" lets the app derive them from the name.
const CategoryForm = ({ initial, onSubmit }) => {
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState(initial?.color ?? null)
  const [icon, setIcon] = useState(initial?.icon ?? null)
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
            autoFocus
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
                className="size-5 rounded-full"
                style={{ background: categoryTint(token) }}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Emoji</p>
        <div
          role="radiogroup"
          aria-label="Emoji"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={icon === null}
            onClick={() => setIcon(null)}
            className={cn(optionClass(icon === null), 'w-auto px-3 text-sm')}
          >
            Auto
          </button>
          {CATEGORY_EMOJI.map((emoji) => (
            <button
              key={emoji}
              type="button"
              role="radio"
              aria-checked={icon === emoji}
              aria-label={emoji}
              onClick={() => setIcon(emoji)}
              className={optionClass(icon === emoji)}
            >
              {emoji}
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
