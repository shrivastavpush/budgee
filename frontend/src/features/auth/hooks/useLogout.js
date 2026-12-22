import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, API_PATHS, clearToken } from '@/shared/api'
import { notify } from '@/shared/utils/notify'
import { outbox } from '@/shared/store'
import { forgetThisDevice } from '@/shared/pwa/pushDevice'
import { useLock } from '@/features/lock/LockContext'
import { UserContext } from '../context/UserContextValue'

// Sign out: used by the profile menu and the settings page.
export const useLogout = (message = 'Logged out') => {
  const { clearUser } = useContext(UserContext)
  const navigate = useNavigate()
  const lock = useLock()

  return async () => {
    // Reminders belong to this account: stop them on this device. This needs the
    // signed-in token, so it finishes (briefly capped) before the token is cleared.
    await Promise.race([
      forgetThisDevice(),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ])
    // Clear the httpOnly refresh cookie server-side; fire-and-forget.
    api.post(API_PATHS.AUTH.LOGOUT).catch(() => {})
    lock.disable() // the lock belongs to this account on this device
    outbox.clear() // never carry one account's unsent rows to the next
    clearToken()
    clearUser()
    navigate('/login', { replace: true })
    notify.success(message)
  }
}
