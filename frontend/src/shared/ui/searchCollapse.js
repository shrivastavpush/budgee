import { cn } from '@/shared/lib/utils'

// Classes for a sibling control that slides away while the search box is focused, so
// the box visibly grows. Assumes a `gap-2` row (the margin cancels the gap).
export const collapseWhenSearching = (searching) =>
  cn(
    'transition-[width,margin,opacity] duration-300 ease-[var(--ease-out)]',
    searching && 'pointer-events-none -ml-2 w-0 overflow-hidden opacity-0'
  )
