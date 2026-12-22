import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { keys, useAction } from '@/shared/query'
import { notify } from '@/shared/utils/notify.js'
import { userTimeZone } from '@/shared/utils/dateRange'
import { currentSubscription, keyToBytes, pushSupported } from './pushDevice'

const sameKey = (buffer, bytes) => {
  if (!buffer) return false
  const a = new Uint8Array(buffer)
  return a.length === bytes.length && a.every((v, i) => v === bytes[i])
}

const OFF = { hour: null, weekly: false, alerts: false }

// What this device can do right now:
// 'unavailable' (server not set up) | 'blocked' (permission denied) | 'off' | 'on',
// plus the saved settings { hour: daily hour | null, weekly, alerts: budget alerts }.
const loadPush = async () => {
  const { data: cfg } = await api.get(API_PATHS.PUSH.CONFIG)
  if (!cfg.enabled) return { status: 'unavailable', prefs: OFF }
  if (Notification.permission === 'denied')
    return { status: 'blocked', prefs: OFF }
  const sub = await currentSubscription()
  if (!sub) return { status: 'off', prefs: OFF }
  const { data } = await api.get(API_PATHS.PUSH.STATUS, {
    params: { endpoint: sub.endpoint },
  })
  return data ? { status: 'on', prefs: data } : { status: 'off', prefs: OFF }
}

// Reminder settings for this device. `status` is also 'loading' and 'unsupported'.
export const usePush = () => {
  const qc = useQueryClient()
  const act = useAction()
  const supported = pushSupported()
  const query = useQuery({
    queryKey: keys.push,
    queryFn: loadPush,
    enabled: supported,
  })
  const set = (value) => qc.setQueryData(keys.push, value)

  const status = !supported
    ? 'unsupported'
    : query.isPending
      ? 'loading'
      : query.isError
        ? 'unavailable'
        : query.data.status
  const prefs = query.data?.prefs ?? OFF

  // Ask permission, subscribe this browser, and save what it wants.
  const enable = async ({ hour, weekly, alerts }) => {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      set({ status: 'blocked', prefs: OFF })
      notify.error(
        'Notifications are blocked. Allow them for Budgee in your browser settings.'
      )
      return false
    }
    const { ok } = await act(
      async () => {
        const { data: cfg } = await api.get(API_PATHS.PUSH.CONFIG)
        const reg = await navigator.serviceWorker.ready
        const key = keyToBytes(cfg.publicKey)
        let sub = await reg.pushManager.getSubscription()
        // A subscription made with another (rotated) VAPID key can't receive our pushes.
        if (sub && !sameKey(sub.options?.applicationServerKey, key)) {
          await sub.unsubscribe()
          sub = null
        }
        sub ??= await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        })
        const { data } = await api.post(API_PATHS.PUSH.SUBSCRIBE, {
          subscription: sub.toJSON(),
          tz: userTimeZone(),
          hour,
          weekly,
          alerts,
        })
        set({ status: 'on', prefs: data })
      },
      { success: 'Reminders are on', failure: "Couldn't turn on reminders" }
    )
    return ok
  }

  const update = async (patch) => {
    const sub = await currentSubscription()
    if (!sub) return false
    const { ok, data } = await act(
      () =>
        api.patch(API_PATHS.PUSH.UPDATE, { endpoint: sub.endpoint, ...patch }),
      { failure: "Couldn't save your reminder settings" }
    )
    if (ok) set({ status: 'on', prefs: data.data })
    return ok
  }

  const disable = async () => {
    const { ok } = await act(
      async () => {
        const sub = await currentSubscription()
        if (sub) {
          await api.post(API_PATHS.PUSH.UNSUBSCRIBE, { endpoint: sub.endpoint })
          await sub.unsubscribe()
        }
        set({ status: 'off', prefs: OFF })
      },
      { success: 'Reminders are off', failure: "Couldn't turn off reminders" }
    )
    return ok
  }

  return { status, prefs, enable, update, disable }
}
