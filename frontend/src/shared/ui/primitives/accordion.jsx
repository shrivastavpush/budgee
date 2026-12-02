import { Accordion as AccordionPrimitive } from 'radix-ui'
import { IconPlus } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'

const Accordion = (props) => (
  <AccordionPrimitive.Root data-slot="accordion" {...props} />
)

const AccordionItem = ({ className, ...props }) => (
  <AccordionPrimitive.Item
    data-slot="accordion-item"
    className={cn('rounded-card border border-border/60 bg-card', className)}
    {...props}
  />
)

const AccordionTrigger = ({ className, children, ...props }) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      data-slot="accordion-trigger"
      className={cn(
        'group flex flex-1 cursor-pointer items-center justify-between gap-4 rounded-card px-5 py-4 text-left font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
        className
      )}
      {...props}
    >
      {children}
      <IconPlus
        aria-hidden="true"
        className="shrink-0 text-xl text-primary transition-transform duration-300 group-data-[state=open]:rotate-45"
      />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
)

const AccordionContent = ({ className, children, ...props }) => (
  <AccordionPrimitive.Content
    data-slot="accordion-content"
    className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
    {...props}
  >
    <div
      className={cn(
        'px-5 pb-5 text-sm leading-6 text-muted-foreground',
        className
      )}
    >
      {children}
    </div>
  </AccordionPrimitive.Content>
)

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
