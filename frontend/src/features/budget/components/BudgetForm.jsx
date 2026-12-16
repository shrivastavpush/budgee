import { useState } from 'react'
import Button from '@/shared/ui/Button'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import { useCategoryNames } from '@/shared/store'
import { TextField } from '@/shared/ui/primitives/text-field'

// Create or edit one budget. `suggestions` are categories you already spend in.
const BudgetForm = ({ initial, suggestions = [], onSubmit }) => {
  const [category, setCategory] = useState(initial?.category ?? '')
  const [limit, setLimit] = useState(initial?.limit ?? '')
  const [saving, setSaving] = useState(false)
  const editing = Boolean(initial)
  // Your expense categories first, then any you spend in that aren't saved yet.
  const saved = useCategoryNames('expense')
  const options = [...saved, ...suggestions.filter((n) => !saved.includes(n))]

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
        <SearchableSelect
          label="Category"
          id="budget-category"
          value={category}
          disabled={editing}
          options={options.map((name) => ({ value: name, label: name }))}
          onChange={setCategory}
          placeholder="Food, rent, travel…"
          allowCustomValue
          noResultsText="No matching categories"
        />
        {!editing &&
          category.trim() &&
          !options.some(
            (name) => name.toLowerCase() === category.trim().toLowerCase()
          ) && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              This category will be saved with the budget.
            </p>
          )}
      </div>

      <div>
        <TextField
          label="Monthly limit (₹)"
          id="budget-limit"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          placeholder="e.g. 8000"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        />
      </div>

      <Button type="submit" isLoading={saving}>
        {editing ? 'Save budget' : 'Set budget'}
      </Button>
    </form>
  )
}

export default BudgetForm
