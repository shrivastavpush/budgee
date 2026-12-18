import { useState } from 'react'
import SwitchRow from '@/shared/ui/SwitchRow'
import { usePush } from '@/shared/pwa/usePush'

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const hourLabel = (h) =>
  `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? 'AM' : 'PM'}`

const NOTES = {
  unsupported:
    'This browser can’t show reminders. On iPhone, add Budgee to your Home Screen first.',
  unavailable: 'Reminders aren’t set up on the server yet.',
  blocked:
    'Notifications are blocked for Budgee. Allow them in your browser or phone settings, then come back.',
}

// A daily "log today's spending" nudge and a Sunday-evening recap, as push
// notifications on this device. Turning either on asks the browser for permission.
const RemindersSettings = () => {
  const { status, prefs, enable, update, disable } = usePush()
  const [busy, setBusy] = useState(false)
  const dailyOn = prefs.hour !== null
  const on = status === 'on'

  // One change at a time: a second tap while the first is saving is ignored.
  const run = async (action) => {
    if (busy || status === 'loading') return
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  // Turning the last reminder off also removes this device's subscription.
  const change = (patch) =>
    run(() => {
      const next = { ...prefs, ...patch }
      if (!on) return enable(next)
      if (next.hour === null && !next.weekly && !next.alerts) return disable()
      return update(patch)
    })
  const setDaily = (checked) => change({ hour: checked ? 20 : null })
  const setWeekly = (checked) => change({ weekly: checked })
  const setAlerts = (checked) => change({ alerts: checked })

  if (NOTES[status]) {
    return <p className="text-sm text-muted-foreground">{NOTES[status]}</p>
  }

  return (
    <div className="space-y-4">
      <SwitchRow
        title="Daily reminder"
        description="A nudge to log your spending, only if you haven't yet today"
        checked={dailyOn}
        onCheckedChange={setDaily}
      />
      {dailyOn && (
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Remind me at</span>
          <select
            className="rounded-control border border-outline-variant bg-transparent px-3 py-2"
            value={prefs.hour}
            disabled={busy}
            onChange={(e) =>
              run(() => update({ hour: Number(e.target.value) }))
            }
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {hourLabel(h)}
              </option>
            ))}
          </select>
        </label>
      )}
      <SwitchRow
        title="Weekly recap"
        description="Sunday evening: how much you spent this week"
        checked={prefs.weekly}
        onCheckedChange={setWeekly}
      />
      <SwitchRow
        title="Budget alerts"
        description="When a category reaches 80% of its monthly budget, and when it goes over"
        checked={prefs.alerts}
        onCheckedChange={setAlerts}
      />
    </div>
  )
}

export default RemindersSettings
