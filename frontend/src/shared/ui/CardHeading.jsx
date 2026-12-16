import { cn } from '@/shared/lib/utils'
import {
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card'

// A card's title, optional description and optional action (a button on the right).
// `flush`: the list or filters follow directly, so the header gets a tighter bottom.
const CardHeading = ({ title, description, action, flush, className }) => (
  <CardHeader className={cn(flush && 'pb-3', className)}>
    <div>
      <CardTitle>{title}</CardTitle>
      {description && <CardDescription>{description}</CardDescription>}
    </div>
    {action}
  </CardHeader>
)

export default CardHeading
