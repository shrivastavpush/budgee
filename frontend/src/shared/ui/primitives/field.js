import { cn } from '@/shared/lib/utils'

// One field style for text, number, date, search and select. size: md (56px) | sm (40px).
export const fieldClass = (size = 'md') =>
  cn(
    'flex w-full min-w-0 rounded-control border border-transparent bg-surface-container-high px-4 text-base text-foreground outline-none transition-[color,background-color,border-color,box-shadow] placeholder:text-subtle disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm',
    size === 'sm' ? 'h-10 text-sm' : 'h-14',
    'hover:border-outline-variant',
    'focus-visible:border-foreground focus-visible:bg-card focus-visible:ring-4 focus-visible:ring-foreground/10',
    'aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20'
  )
