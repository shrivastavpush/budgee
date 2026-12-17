import { useCallback, useMemo, useState } from 'react'
import { resetClientData } from '@/shared/query'
import { UserContext } from './UserContextValue'

const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)

  const updateUser = useCallback((userData) => {
    resetClientData()
    setUser(userData)
  }, [])

  // Same account, new details (name, photo): keep the cached screens.
  const setProfile = useCallback((userData) => setUser(userData), [])

  const clearUser = useCallback(() => {
    resetClientData()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, updateUser, setProfile, clearUser }),
    [user, updateUser, setProfile, clearUser]
  )

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export default UserProvider
