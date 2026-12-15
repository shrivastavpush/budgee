import { useEffect, useMemo, useState } from 'react'
import { SectionLink } from '@/shared/ui/NavLinks'
import { useShell } from '@/app/shell/ShellContext'
import { IconRepeat } from '@/shared/utils/icons'
import { formatTransactionDate } from '@/shared/utils/helper'
import Money from '@/shared/ui/Money'
import { Card } from '@/shared/ui/primitives/card'
import { useRecurring } from '../hooks/useRecurring'

// How many rows the card showed last time, so the dashboard skeleton can reserve its space.
export const DUE_HINT_KEY = 'budgee-due-hint'

const WINDOW_DAYS = 3
const MAX_SHOWN = 3

// Heads-up for recurring expenses that Budgee will record in the next few days,
// so a rent or subscription charge is never a surprise. Hidden when nothing is due.
const DueSoon = () => {
  const { refreshKey } = useShell()
  const { items, loading, fetchItems } = useRecurring()

  useEffect(() => {
    fetchItems()
  }, [fetchItems, refreshKey])

  const [now] = useState(Date.now) // fixed per visit; refreshKey remounts data, not the clock
  const due = useMemo(() => {
    const limit = now + WINDOW_DAYS * 864e5
    return items
      .filter(
        (r) =>
          r.active && r.type === 'expense' && new Date(r.nextRunAt) <= limit
      )
      .sort((a, b) => new Date(a.nextRunAt) - new Date(b.nextRunAt))
  }, [items, now])

  useEffect(() => {
    if (loading) return
    try {
      localStorage.setItem(
        DUE_HINT_KEY,
        String(Math.min(due.length, MAX_SHOWN))
      )
    } catch {
      /* storage unavailable: the skeleton just won't reserve the space */
    }
  }, [loading, due.length])

  if (due.length === 0) return null
  return (
    <Card data-card className="p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xl text-primary"
        >
          <IconRepeat />
        </span>
        <p className="min-w-0 flex-1 text-sm font-semibold">
          Coming up
          <span className="block text-xs font-normal text-muted-foreground">
            Recorded automatically on the day
          </span>
        </p>
        <SectionLink to="/recurring">Manage recurring</SectionLink>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {due.slice(0, MAX_SHOWN).map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium">
              {r.name}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatTransactionDate(r.nextRunAt, 'recent')}
            </span>
            <Money value={r.amount} className="font-semibold" />
          </li>
        ))}
      </ul>
      {due.length > MAX_SHOWN && (
        <p className="mt-1 text-xs text-muted-foreground">
          +{due.length - MAX_SHOWN} more
        </p>
      )}
    </Card>
  )
}

export default DueSoon
