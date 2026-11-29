import { useCallback, useMemo, useState } from 'react'
import { clearDashboardCache } from '../../../shared/utils/dashboardCache'
import { UserContext } from './UserContextValue'

const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)

  const updateUser = useCallback((userData) => {
    clearDashboardCache()
    setUser(userData)
  }, [])

  const clearUser = useCallback(() => {
    clearDashboardCache()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, updateUser, clearUser }),
    [user, updateUser, clearUser]
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export default UserProvider
