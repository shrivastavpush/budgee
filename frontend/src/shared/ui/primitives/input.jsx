import { cn } from '@/shared/lib/utils'
import { fieldClass } from './field'

const Input = ({ className, type, size, ...props }) => (
  <input
    type={type}
    data-slot="input"
    className={cn(fieldClass(size), className)}
    {...props}
  />
)

export { Input }
