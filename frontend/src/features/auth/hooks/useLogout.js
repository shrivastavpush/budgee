import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/shared/utils/apiClient'
import { API_PATHS } from '@/shared/utils/apiPaths'
import { notify } from '@/shared/utils/notify'
import { outbox } from '@/shared/utils/outbox'
import { clearToken } from '@/shared/utils/tokenStore'
import { useLock } from '@/features/lock/LockContext'
import { UserContext } from '../context/UserContextValue'

// Sign out: used by the profile menu and the settings page.
export const useLogout = (message = 'Logged out') => {
  const { clearUser } = useContext(UserContext)
  const navigate = useNavigate()
  const lock = useLock()

  return () => {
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
