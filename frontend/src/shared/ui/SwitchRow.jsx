import { useId } from 'react'
import { Switch } from './primitives/switch'

// A setting with a title, a short explanation and a switch. The whole row is tappable.
const SwitchRow = ({ title, description, checked, onCheckedChange }) => {
  const id = useId()
  return (
    <div
      onClick={() => onCheckedChange(!checked)}
      className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-control border border-border px-4 py-2 text-left"
    >
      <span>
        <span id={id} className="block text-sm font-medium">
          {title}
        </span>
        {description && (
          <span className="block text-xs text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      <Switch
        checked={checked}
        aria-labelledby={id}
        onCheckedChange={onCheckedChange}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )
}

export default SwitchRow
