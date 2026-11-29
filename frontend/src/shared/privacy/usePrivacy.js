import { useContext } from 'react'
import { PrivacyContext } from './PrivacyContext'

export const usePrivacy = () => {
  const ctx = useContext(PrivacyContext)
  if (!ctx) throw new Error('usePrivacy must be used within a PrivacyProvider')
  return ctx
}
