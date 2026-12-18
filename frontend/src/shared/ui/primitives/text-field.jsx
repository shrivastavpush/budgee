import { useId } from 'react'
import { cn } from '@/shared/lib/utils'
import { fieldClass } from './field'

// Types whose browser widget always shows something, so the label must stay raised.
const ALWAYS_RAISED = new Set(['date', 'month', 'time', 'datetime-local'])

// Material 3 filled text field: the label sits inside the field and floats up when
// the field is focused or has a value. The hint (placeholder) only appears once the
// label has floated, so the two never overlap.
const TextField = ({
  label,
  id,
  type,
  placeholder,
  className,
  inputClassName,
  error, // message shown under the field; marks it invalid for assistive tech
  children, // trailing control (e.g. password toggle), positioned inside the field
  ...props
}) => {
  const autoId = useId()
  const fieldId = id ?? autoId
  const raised = ALWAYS_RAISED.has(type)

  return (
    <div className={cn('relative', className)}>
      <input
        id={fieldId}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        data-slot="input"
        placeholder={placeholder ?? ' '}
        className={cn(
          fieldClass(),
          'peer h-14 pt-5 pb-1 placeholder:text-transparent focus:placeholder:text-subtle',
          children && 'pr-11',
          // the native date control is wider than the text: keep its icon inside the box
          raised && 'px-3 text-sm',
          inputClassName
        )}
        {...props}
      />
      <label
        htmlFor={fieldId}
        className={cn(
          'pointer-events-none absolute left-3.5 origin-left text-base text-subtle transition-all duration-200 ease-[var(--ease-out)]',
          'peer-focus:top-2 peer-focus:translate-y-0 peer-focus:scale-[0.78] peer-focus:text-primary',
          'peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:scale-[0.78]',
          raised
            ? 'top-2 translate-y-0 scale-[0.78]'
            : 'top-1/2 -translate-y-1/2'
        )}
      >
        {label}
      </label>
      {children}
      {error && (
        <p
          id={`${fieldId}-error`}
          role="alert"
          className="mt-1.5 px-1 text-xs font-medium text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  )
}

export { TextField }
