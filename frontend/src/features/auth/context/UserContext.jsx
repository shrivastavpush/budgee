import { useCallback, useMemo, useState } from 'react'
import { clearDashboardCache } from '../../../shared/utils/dashboardCache'
import { clearCategories } from '../../../shared/utils/categoryStore'
import { UserContext } from './UserContextValue'

const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)

  const updateUser = useCallback((userData) => {
    clearDashboardCache()
    clearCategories()
    setUser(userData)
  }, [])

  // Same account, new details (name, photo): keep the cached screens.
  const setProfile = useCallback((userData) => setUser(userData), [])

  const clearUser = useCallback(() => {
    clearDashboardCache()
    clearCategories()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, updateUser, setProfile, clearUser }),
    [user, updateUser, setProfile, clearUser]
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export default UserProvider
