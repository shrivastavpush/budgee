import { DropdownMenu as Primitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const DropdownMenu = (props) => <Primitive.Root {...props} />
const DropdownMenuTrigger = (props) => <Primitive.Trigger {...props} />

const DropdownMenuContent = ({ className, sideOffset = 8, ...props }) => (
  <Primitive.Portal>
    <Primitive.Content
      sideOffset={sideOffset}
      className={cn(
        'z-50 min-w-48 rounded-control border border-border bg-card p-1.5 text-card-foreground shadow-float outline-none',
        'data-[state=open]:animate-in data-[state=open]:fade-in-0',
        className
      )}
      {...props}
    />
  </Primitive.Portal>
)

const DropdownMenuItem = ({ className, ...props }) => (
  <Primitive.Item
    className={cn(
      'flex cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-2 text-sm outline-none select-none data-[highlighted]:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground',
      className
    )}
    {...props}
  />
)

const DropdownMenuLabel = ({ className, ...props }) => (
  <Primitive.Label className={cn('px-2.5 py-2', className)} {...props} />
)

const DropdownMenuSeparator = ({ className, ...props }) => (
  <Primitive.Separator
    className={cn('-mx-1.5 my-1.5 h-px bg-border', className)}
    {...props}
  />
)

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
}
