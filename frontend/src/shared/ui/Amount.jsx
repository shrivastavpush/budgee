import { cn } from '@/shared/lib/utils'
import Money from './Money'
import { AMOUNT_TONE } from './tone'

// A signed amount for a transaction: +₹1,000 green for income, −₹1,000 red for expense.
// `muted` greys it out (paused rules). Respects privacy mode through Money.
const Amount = ({ type, value, muted = false, className }) => (
  <span
    className={cn(
      'shrink-0 font-display text-base font-bold tracking-tight',
      muted ? 'text-muted-foreground' : AMOUNT_TONE[type],
      className
    )}
  >
    {type === 'income' ? '+' : '−'}
    <Money value={value} plain />
  </span>
)

export default Amount
