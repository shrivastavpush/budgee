import { useCallback, useEffect, useMemo, useState } from 'react'
import { formatINR, formatINRCompact } from '@/shared/utils/helper.js'
import { PrivacyContext } from './PrivacyContext'
import { storage } from '@/shared/utils/safeStorage.js'

const STORAGE_KEY = 'budgee-hide-amounts'
// Fixed width on purpose: the mask must not hint at how large the amount is.
const MASK = '₹ ****'

const readStored = () => {
  try {
    return storage.get(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

// "Privacy mode": when on, every money value in the UI renders as ₹ ****.
// The preference is remembered and stays in sync across tabs.
export const PrivacyProvider = ({ children }) => {
  const [hidden, setHidden] = useState(readStored)

  useEffect(() => {
    try {
      storage.set(STORAGE_KEY, String(hidden))
    } catch {
      // Storage unavailable: the choice just won't persist.
    }
  }, [hidden])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setHidden(e.newValue === 'true')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggle = useCallback(() => setHidden((h) => !h), [])

  const value = useMemo(
    () => ({
      hidden,
      toggle,
      money: (amount) => (hidden ? MASK : formatINR(amount)),
      moneyCompact: (amount) => (hidden ? '****' : formatINRCompact(amount)),
    }),
    [hidden, toggle]
  )

  return (
    <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
  )
}
