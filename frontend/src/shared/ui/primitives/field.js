import { cn } from '@/shared/lib/utils'

// One field style for text, number, date, search and select. size: md (56px) | sm (40px).
export const fieldClass = (size = 'md') =>
  cn(
    'flex w-full min-w-0 rounded-control border border-border bg-muted px-3.5 text-base text-foreground outline-none transition-[color,background-color,border-color,box-shadow] placeholder:text-subtle disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm',
    size === 'sm' ? 'h-10' : 'h-14',
    'hover:border-accent-border',
    'focus-visible:border-primary focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring/30',
    'aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20'
  )
