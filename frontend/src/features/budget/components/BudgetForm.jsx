import { useState } from 'react'
import { cn } from '@/shared/lib/utils'
import Button from '@/shared/ui/Button'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'

// Create or edit one budget. `suggestions` are categories you already spend in.
const BudgetForm = ({ initial, suggestions = [], onSubmit }) => {
  const [category, setCategory] = useState(initial?.category ?? '')
  const [limit, setLimit] = useState(initial?.limit ?? '')
  const [saving, setSaving] = useState(false)
  const editing = Boolean(initial)

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      await onSubmit({ category, limit })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <Label htmlFor="budget-category" className="mb-2">
          Category
        </Label>
        <Input
          id="budget-category"
          value={category}
          disabled={editing}
          placeholder="Food, rent, travel…"
          onChange={(e) => setCategory(e.target.value)}
        />
        {!editing && suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setCategory(s)}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  category === s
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
        <Label htmlFor="budget-limit" className="mb-2">
          Monthly limit (₹)
        </Label>
        <Input
          id="budget-limit"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          autoFocus={editing}
          placeholder="e.g. 8000"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        />
      </div>

      <Button type="submit" isLoading={saving} className="h-12">
        {editing ? 'Save budget' : 'Set budget'}
      </Button>
    </form>
  )
}

export default BudgetForm
