import { useId, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { IconCheck, IconChevronDown } from '@/shared/utils/icons'
import { TextField } from './text-field'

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
}) => {
  const autoId = useId()
  const controlId = id ?? autoId
  const listboxId = `${controlId}-options`
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const filter = allowCustomValue ? value : query
  const matches = options.filter((option) =>
    option.label.toLowerCase().includes(filter.trim().toLowerCase())
  )
  const selected = options.find(
    (option) => String(option.value) === String(value)
  )
  const inputValue = allowCustomValue
    ? value
    : open
      ? query
      : (selected?.label ?? '')

  const choose = (option) => {
    onChange(option.value)
    setQuery('')
    setOpen(false)
  }

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <TextField
        label={label}
        id={controlId}
        type="text"
        placeholder={placeholder}
        value={inputValue}
        role="combobox"
        aria-haspopup="listbox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={
          open && matches[activeIndex]
            ? `${listboxId}-option-${activeIndex}`
            : undefined
        }
        autoComplete="off"
        onFocus={() => {
          const nextFilter = allowCustomValue ? value : ''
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
        }}
        onChange={(e) => {
          if (allowCustomValue) onChange(e.target.value)
          else setQuery(e.target.value)
          setOpen(true)
          setActiveIndex(0)
        }}
        onKeyDown={(e) => {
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
        }}
      >
        <IconChevronDown
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground transition-transform',
            open && 'rotate-180'
          )}
        />
      </TextField>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-control border border-border bg-card shadow-float">
          <div
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="max-h-52 overflow-y-auto p-1"
          >
            {matches.length ? (
              matches.map((option, index) => {
                const isSelected = String(option.value) === String(value)
                return (
                  <div
                    key={option.value}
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
