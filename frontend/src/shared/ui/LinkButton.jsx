import { cn } from '@/shared/lib/utils'

// A button that reads as an inline text link ("Download a template", "Show all").
const LinkButton = ({ className, ...props }) => (
  <button
    type="button"
    className={cn(
      'cursor-pointer text-xs font-medium text-primary outline-none hover:underline focus-visible:underline',
      className
    )}
    {...props}
  />
)

export default LinkButton
