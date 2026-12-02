import { useRef, useState } from 'react'
import { IconSearch, IconX } from '@/shared/utils/icons'
import { Input } from '@/shared/ui/primitives/input'

// Search box with a clear (✕) button. Reports focus so the row can hide its other
// controls while typing: onFocusChange(true | false).
const SearchField = ({
  value,
  onChange,
  onFocusChange,
  label,
  placeholder,
  className,
}) => {
  const ref = useRef(null)
  const [focused, setFocused] = useState(false)
  const setFocus = (next) => {
    setFocused(next)
    onFocusChange?.(next)
  }
  return (
    <div className={className}>
      <IconSearch
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={ref}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        size="sm"
        className="pr-10 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
      />
      {(focused || value) && (
        <button
          type="button"
          aria-label={value ? 'Clear search' : 'Close search'}
          // keep focus in the field so the tap isn't swallowed by the blur
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => (value ? onChange('') : ref.current?.blur())}
          className="absolute top-1/2 right-2 flex animate-[pop-in_220ms_var(--ease-out)_both] size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <IconX aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default SearchField
