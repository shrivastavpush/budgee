import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const RadioGroup = ({ className, ...props }) => (
  <RadioGroupPrimitive.Root
    data-slot="radio-group"
    className={cn(className)}
    {...props}
  />
)

const RadioGroupItem = ({ className, ...props }) => (
  <RadioGroupPrimitive.Item
    data-slot="radio-group-item"
    className={cn(className)}
    {...props}
  />
)

export { RadioGroup, RadioGroupItem }
