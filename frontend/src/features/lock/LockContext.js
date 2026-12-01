import { createContext, useContext } from 'react'

export const LockContext = createContext(null)

export const useLock = () => {
  const ctx = useContext(LockContext)
  if (!ctx) throw new Error('useLock must be used within a LockProvider')
  return ctx
}
