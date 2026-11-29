import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const Label = ({ className, ...props }) => (
  <LabelPrimitive.Root
    data-slot="label"
    className={cn(
      'flex items-center gap-2 text-[13px] leading-none font-semibold text-muted-foreground select-none',
      className
    )}
    {...props}
  />
)

export { Label }
