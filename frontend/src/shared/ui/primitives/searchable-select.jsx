import { useId, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { IconCheck, IconChevronDown } from '@/shared/utils/icons'
import { fieldClass } from './field'
import { TextField } from './text-field'

// The one dropdown of the app (categories, trips, sort, filters, settings).
//   options     [{ value, label, group? }]; a `group` adds a small heading when it changes
//   searchable  false: a plain picker (short lists); the field can't be typed into
//   size="sm"   compact field without the floating label, for filter bars (use aria-label)
//   allowCustomValue  free text that suggests options (a category name)
const SearchableSelect = ({
  label,
  id,
  value,
  options,
  onChange,
  placeholder,
  allowCustomValue = false,
  noResultsText = 'No matching options',
  addLabel,
  onAdd,
  size,
  searchable = true,
  disabled,
  className,
  'aria-label': ariaLabel,
}) => {
  const autoId = useId()
  const controlId = id ?? autoId
  const listboxId = `${controlId}-options`
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const filter = allowCustomValue ? String(value ?? '') : query
  const matches = options.filter((option) =>
    option.label.toLowerCase().includes(filter.trim().toLowerCase())
  )
  const selected = options.find(
    (option) => String(option.value) === String(value)
  )
  const inputValue = allowCustomValue
    ? value
    : open && searchable
      ? query
      : (selected?.label ?? '')

  const choose = (option) => {
    onChange(option.value)
    setQuery('')
    setOpen(false)
  }

  const inputProps = {
    id: controlId,
    type: 'text',
    value: inputValue,
    role: 'combobox',
    'aria-haspopup': 'listbox',
    'aria-autocomplete': searchable ? 'list' : 'none',
    'aria-expanded': open,
    'aria-controls': listboxId,
    'aria-activedescendant':
      open && matches[activeIndex]
        ? `${listboxId}-option-${activeIndex}`
        : undefined,
    autoComplete: 'off',
    disabled,
    readOnly: !searchable,
    onFocus: () => {
      const nextFilter = allowCustomValue ? String(value ?? '') : ''
      const nextMatches = options.filter((option) =>
        option.label.toLowerCase().includes(nextFilter.trim().toLowerCase())
      )
      const selectedIndex = nextMatches.findIndex(
        (option) => String(option.value) === String(value)
      )
      setQuery('')
      setOpen(true)
      setActiveIndex(
        selectedIndex >= 0 ? selectedIndex : nextMatches.length ? 0 : -1
      )
    },
    onClick: () => setOpen(true),
    onChange: (e) => {
      if (allowCustomValue) onChange(e.target.value)
      else setQuery(e.target.value)
      setOpen(true)
      setActiveIndex(0)
    },
    onKeyDown: (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setOpen(true)
        setActiveIndex((active) =>
          matches.length ? (active + 1) % matches.length : -1
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setOpen(true)
        setActiveIndex((active) =>
          matches.length
            ? active < 0
              ? matches.length - 1
              : (active - 1 + matches.length) % matches.length
            : -1
        )
      } else if (e.key === 'Enter' && open) {
        e.preventDefault()
        if (matches[activeIndex]) choose(matches[activeIndex])
        else setOpen(false)
      } else if (e.key === 'Escape' && open) {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        setQuery('')
      }
    },
  }
  const plain = !searchable && 'cursor-pointer caret-transparent'

  const chevron = (
    <IconChevronDown
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground transition-transform',
        open && 'rotate-180'
      )}
    />
  )

  return (
    <div
      className={cn('relative', className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      {size === 'sm' ? (
        <div className="relative">
          <input
            {...inputProps}
            aria-label={ariaLabel ?? label}
            data-slot="input"
            placeholder={placeholder}
            className={cn(fieldClass('sm'), 'pr-10', plain)}
          />
          {chevron}
        </div>
      ) : (
        <TextField
          {...inputProps}
          label={label}
          placeholder={placeholder}
          inputClassName={plain || undefined}
        >
          {chevron}
        </TextField>
      )}

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-control border border-border bg-card shadow-float">
          <div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel ?? label}
            className="max-h-52 overflow-y-auto p-1"
          >
            {matches.length ? (
              matches.map((option, index) => {
                const isSelected = String(option.value) === String(value)
                const heading =
                  option.group && option.group !== matches[index - 1]?.group
                return (
                  <div key={option.value}>
                    {heading && (
                      <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
                        {option.group}
                      </p>
                    )}
                    <div
                      id={`${listboxId}-option-${index}`}
                      role="option"
                      aria-selected={isSelected}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => choose(option)}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 text-sm',
                        activeIndex === index
                          ? 'bg-accent-soft text-foreground'
                          : 'text-foreground hover:bg-muted'
                      )}
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected && (
                        <IconCheck
                          aria-hidden="true"
                          className="shrink-0 text-primary"
                        />
                      )}
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="px-3 py-3 text-sm text-muted-foreground">
                {noResultsText}
              </p>
            )}
          </div>
          {addLabel && onAdd && (
            <div className="border-t border-border p-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setQuery('')
                  onAdd()
                }}
                className="flex min-h-11 w-full items-center rounded-control px-3 text-left text-sm font-medium text-primary hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none"
              >
                {addLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { SearchableSelect }
