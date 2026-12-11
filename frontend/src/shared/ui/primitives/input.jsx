import { cn } from '@/shared/lib/utils'
import { fieldClass } from './field'

const Input = ({ className, type, size, ref, ...props }) => (
  <input
    ref={ref}
    type={type}
    data-slot="input"
    className={cn(fieldClass(size), className)}
    {...props}
  />
)

export { Input }
