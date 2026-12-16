import { cn } from '@/shared/lib/utils'

// "Label ........ value" line used in summary cards. `total` adds the divider above
// (the last line of a block) and a calmer value weight.
const StatRow = ({ label, children, tone, total }) => (
  <div
    className={cn(
      'flex items-baseline justify-between text-sm',
      total && 'border-t border-border pt-3'
    )}
  >
    <span className="text-muted-foreground">{label}</span>
    <span className={cn(total ? 'font-medium' : 'font-semibold', tone)}>
      {children}
    </span>
  </div>
)

export default StatRow
