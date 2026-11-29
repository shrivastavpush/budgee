import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/primitives/accordion'

export const FaqList = ({ faqs }) => (
  <Accordion type="single" collapsible className="mt-10 space-y-3">
    {faqs.map(({ q, a }) => (
      <AccordionItem key={q} value={q} data-item>
        <AccordionTrigger>{q}</AccordionTrigger>
        <AccordionContent>{a}</AccordionContent>
      </AccordionItem>
    ))}
  </Accordion>
)
