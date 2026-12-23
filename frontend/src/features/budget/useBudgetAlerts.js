import { useEffect } from 'react'
import { notify } from '@/shared/utils/notify'
import { useQueryClient } from '@tanstack/react-query'
import { keys } from '@/shared/query'
import { fetchBudgetList } from './hooks/useBudgets'
import { formatINRWhole } from '@/shared/utils/helper'
import { haptic } from '@/shared/motion'
import { onTx } from '@/shared/store'
import { evaluateAlerts } from './alerts'
import { storage } from '@/shared/utils/safeStorage.js'

const KEY = 'budgee-budget-alerts'

const read = () => {
  try {
    return JSON.parse(storage.get(KEY)) ?? {}
  } catch {
    return {}
  }
}

const check = async (qc) => {
  try {
    const now = new Date()
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    // Shares the cached/in-flight budgets request instead of fetching again.
    const budgets = await qc.fetchQuery({
      queryKey: keys.budgets,
      queryFn: fetchBudgetList,
      staleTime: 10_000,
    })
    const { alerts, next } = evaluateAlerts(budgets, read(), monthKey)
    storage.set(KEY, JSON.stringify(next))
    if (!alerts.length) return

    haptic('warning')
    const over = alerts.filter((a) => a.level === 100)
    if (alerts.length > 1) {
      notify.warning(`${alerts.length} budgets need attention`, {
        description: alerts
          .map(
            (a) => `${a.category} ${a.level === 100 ? 'is over' : 'is at 80%'}`
          )
          .join(' · '),
      })
    } else if (over.length) {
      const a = over[0]
      notify.error(`${a.category} budget exceeded`, undefined, {
        description: `${formatINRWhole(a.spent - a.limit)} over your ${formatINRWhole(a.limit)} limit.`,
      })
    } else {
      const a = alerts[0]
      notify.warning(`${a.category} is at 80% of its budget`, {
        description: `${formatINRWhole(a.limit - a.spent)} left this month.`,
      })
    }
  } catch {
    // Alerts are a nicety; never surface their own failures.
  }
}

// Mounted once in the shell: checks when the app opens and after each new expense.
export const useBudgetAlerts = () => {
  const qc = useQueryClient()
  useEffect(() => {
    const first = setTimeout(() => check(qc), 2500) // let the first screen settle
    const off = onTx('settled', (e) => e.kind === 'expense' && check(qc))
    return () => {
      clearTimeout(first)
      off()
    }
  }, [qc])
}
