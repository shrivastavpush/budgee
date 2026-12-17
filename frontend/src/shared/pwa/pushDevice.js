import { api, API_PATHS } from '@/shared/api'

export const pushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

// This browser's push subscription, if it has one.
export const currentSubscription = async () => {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

// Stop reminders on this device (used when signing out, so the next person on a shared
// device doesn't get the previous account's notifications). Best effort, never throws.
export const forgetThisDevice = async () => {
  try {
    const sub = await currentSubscription()
    if (!sub) return
    await api
      .post(API_PATHS.PUSH.UNSUBSCRIBE, { endpoint: sub.endpoint })
      .catch(() => {})
    await sub.unsubscribe()
  } catch {
    /* nothing to do */
  }
}

// The server's public VAPID key (base64url) as the bytes the browser wants.
export const keyToBytes = (base64url) => {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}
