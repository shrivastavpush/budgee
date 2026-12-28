import { cn } from '@/shared/lib/utils'

// A button that reads as an inline text link ("Download a template", "Show all").
const LinkButton = ({ className, ...props }) => (
  <button
    type="button"
    className={cn(
      'cursor-pointer rounded-sm text-xs font-medium text-primary outline-none hover:underline focus-visible:underline focus-visible:ring-[3px] focus-visible:ring-ring/40',
      className
    )}
    {...props}
  />
)

export default LinkButton
