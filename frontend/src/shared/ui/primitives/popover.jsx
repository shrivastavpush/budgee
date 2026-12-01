import { Popover as Primitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const Popover = (props) => <Primitive.Root {...props} />
const PopoverTrigger = (props) => <Primitive.Trigger {...props} />

const PopoverContent = ({
  className,
  align = 'end',
  sideOffset = 8,
  ...props
}) => (
  <Primitive.Portal>
    <Primitive.Content
      align={align}
      sideOffset={sideOffset}
      className={cn(
        'z-50 w-72 rounded-control border border-border bg-card p-4 text-card-foreground shadow-float outline-none',
        className
      )}
      {...props}
    />
  </Primitive.Portal>
)

export { Popover, PopoverTrigger, PopoverContent }
