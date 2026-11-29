import { Tabs as TabsPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const Tabs = ({ className, ...props }) => (
  <TabsPrimitive.Root data-slot="tabs" className={className} {...props} />
)

const TabsList = ({ className, ...props }) => (
  <TabsPrimitive.List
    data-slot="tabs-list"
    className={cn(
      'relative grid w-full grid-cols-2 rounded-xl bg-muted p-1',
      className
    )}
    {...props}
  />
)

const TabsTrigger = ({ className, ...props }) => (
  <TabsPrimitive.Trigger
    data-slot="tabs-trigger"
    className={cn(
      'relative z-10 cursor-pointer rounded-lg py-2 text-sm font-semibold text-muted-foreground transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=active]:text-foreground',
      className
    )}
    {...props}
  />
)

const TabsContent = ({ className, ...props }) => (
  <TabsPrimitive.Content
    data-slot="tabs-content"
    className={cn('outline-none', className)}
    {...props}
  />
)

export { Tabs, TabsList, TabsTrigger, TabsContent }
