import { Accordion as AccordionPrimitive } from 'radix-ui'
import { IconPlus } from '@/shared/utils/icons'
import { cn } from '@/shared/lib/utils'

const Accordion = (props) => (
  <AccordionPrimitive.Root data-slot="accordion" {...props} />
)

const AccordionItem = ({ className, ...props }) => (
  <AccordionPrimitive.Item
    data-slot="accordion-item"
    className={cn(
      'rounded-card bg-card shadow-card transition-colors duration-300 data-[state=open]:bg-accent-soft',
      className
    )}
    {...props}
  />
)

const AccordionTrigger = ({ className, children, ...props }) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      data-slot="accordion-trigger"
      className={cn(
        'group flex flex-1 cursor-pointer items-center justify-between gap-4 rounded-card px-6 py-5 text-left font-display text-lg font-semibold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
        className
      )}
      {...props}
    >
      {children}
      <IconPlus
        aria-hidden="true"
        className="size-9 shrink-0 rounded-full bg-foreground p-2 text-background transition-transform duration-300 ease-[var(--spring-soft)] group-data-[state=open]:rotate-45"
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
        'px-6 pb-6 text-[0.9375rem] leading-7 text-foreground/80',
        className
      )}
    >
      {children}
    </div>
  </AccordionPrimitive.Content>
)

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
