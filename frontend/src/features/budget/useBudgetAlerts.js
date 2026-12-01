import { useEffect } from 'react'
import { notify } from '@/shared/utils/notify'
import axiosInstance from '@/shared/utils/axiosInstance'
import { API_PATHS } from '@/shared/utils/apiPaths'
import { formatINRWhole } from '@/shared/utils/helper'
import { haptic } from '@/shared/utils/haptics'
import { onTx } from '@/shared/utils/txEvents'
import { evaluateAlerts } from './alerts'

const KEY = 'budgee-budget-alerts'

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

const check = async () => {
  try {
    const now = new Date()
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const res = await axiosInstance.get(API_PATHS.BUDGET.LIST, {
      params: { tz },
    })
    const { alerts, next } = evaluateAlerts(
      res.data?.budgets ?? [],
      read(),
      monthKey
    )
    localStorage.setItem(KEY, JSON.stringify(next))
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
  useEffect(() => {
    const first = setTimeout(check, 2500) // let the first screen settle
    const off = onTx('settled', (e) => e.kind === 'expense' && check())
    return () => {
      clearTimeout(first)
      off()
    }
  }, [])
}
