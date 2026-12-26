import { useEffect, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { useCategoryState, useGroupList } from '@/shared/store'
import SearchField from '@/shared/ui/SearchField.jsx'
import { collapseWhenSearching } from '@/shared/ui/searchCollapse.js'
import { SearchableSelect } from '@/shared/ui/primitives/searchable-select'
import { FILTER_BAR } from '@/shared/ui/layoutStyle'
import { NOUN, SORTS } from './listConfig'

// Category names for the dropdown: one list for a type, both (grouped) for All.
// Switching type drops a chosen name that isn't in the new list (see Transactions page).
const useCategoryGroups = (kind) => {
  const { items } = useCategoryState()
  const of = (t) => items.filter((c) => c.type === t).map((c) => c.name)
  if (kind === 'all') {
    return [
      { label: 'Expenses', names: of('expense') },
      { label: 'Income', names: of('income') },
    ].filter((g) => g.names.length)
  }
  return [{ label: null, names: of(kind) }]
}

// Search, amount range and sort for the list. Typing is debounced so each
// keystroke doesn't hit the API.
const FilterBar = ({ filters, onFilters, kind }) => {
  const [text, setText] = useState(filters.q || '')
  const [focused, setFocused] = useState(false)
  const groups = useCategoryGroups(kind)
  const hasCategories = groups.some((g) => g.names.length > 0)
  const trips = useGroupList()

  useEffect(() => {
    if (text === (filters.q || '')) return
    const id = setTimeout(() => onFilters({ q: text.trim() }), 300)
    return () => clearTimeout(id)
    // onFilters changes identity every render; only the typed text should retrigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <div className={FILTER_BAR}>
      <SearchField
        className="relative min-w-40 flex-1 basis-full sm:basis-auto"
        label={`Search ${NOUN[kind]}`}
        placeholder={`Search ${NOUN[kind]}…`}
        value={text}
        onChange={setText}
        onFocusChange={setFocused}
      />

      {hasCategories && (
        <div
          inert={focused}
          className={cn(
            'order-last min-w-[8.5rem] flex-1 sm:order-none sm:w-40 sm:min-w-0 sm:flex-none',
            collapseWhenSearching(focused),
            // phones: this one sits on its own line, so it folds away vertically
            focused && 'max-sm:m-0 max-sm:h-0'
          )}
        >
          <SearchableSelect
            aria-label="Category"
            size="sm"
            value={filters.category || ''}
            options={[
              {
                value: '',
                label: kind === 'income' ? 'All sources' : 'Any category',
              },
              ...groups.flatMap((g) =>
                g.names.map((name) => ({
                  value: name,
                  label: name,
                  group: g.label,
                }))
              ),
            ]}
            onChange={(category) => onFilters({ category })}
            noResultsText="No matching categories"
          />
        </div>
      )}

      {trips.length > 0 && (
        <div
          inert={focused}
          className={cn(
            'order-last min-w-[8.5rem] flex-1 sm:order-none sm:w-40 sm:min-w-0 sm:flex-none',
            collapseWhenSearching(focused),
            focused && 'max-sm:m-0 max-sm:h-0'
          )}
        >
          <SearchableSelect
            aria-label="Trip or group"
            size="sm"
            value={filters.groupId || ''}
            options={[
              { value: '', label: 'All trips & groups' },
              ...trips.map((g) => ({ value: String(g.id), label: g.name })),
            ]}
            onChange={(groupId) => onFilters({ groupId })}
            noResultsText="No matching trips or groups"
          />
        </div>
      )}

      <div
        inert={focused}
        className={cn(
          'shrink-0 sm:w-36 sm:flex-none',
          hasCategories ? 'w-[9.75rem] flex-none' : 'w-full',
          collapseWhenSearching(focused)
        )}
      >
        <SearchableSelect
          aria-label="Sort"
          size="sm"
          searchable={false}
          value={filters.sort || 'newest'}
          options={SORTS}
          onChange={(sort) => onFilters({ sort })}
        />
      </div>
    </div>
  )
}

export default FilterBar
