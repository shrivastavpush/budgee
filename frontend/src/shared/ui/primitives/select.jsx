import { useId } from 'react'
import { IconChevronDown } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'
import { fieldClass } from './field'

// Native <select> (best on mobile) styled exactly like Input, with a chevron.
// With a `label` it becomes a Material filled field: the label stays raised above
// the chosen value, matching TextField.
const Select = ({ className, size, label, id, children, ...props }) => {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <div className="relative">
      <select
        id={fieldId}
        data-slot="select"
        className={cn(
          fieldClass(size),
          'cursor-pointer appearance-none pr-10',
          label && 'h-14 pt-5 pb-1',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {label && (
        <label
          htmlFor={fieldId}
          className="pointer-events-none absolute top-2 left-3.5 origin-left scale-[0.78] text-base text-subtle"
        >
          {label}
        </label>
      )}
      <IconChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export { Select }
