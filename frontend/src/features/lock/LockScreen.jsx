import { useEffect, useState } from 'react'
import { IconFingerprint } from '@/shared/utils/icons'
import { haptic } from '@/shared/utils/haptics'
import { cn } from '@/shared/lib/utils'
import PinPad from './PinPad'
import {
  COOLDOWN_MS,
  MAX_ATTEMPTS,
  endCooldown,
  getCooldownUntil,
  readConfig,
  startCooldown,
  verifyBiometrics,
  verifyPin,
} from './lockStore'

const useCountdown = (until) => {
  const [left, setLeft] = useState(() => Math.max(0, until - Date.now()))
  useEffect(() => {
    if (!until) return
    const tick = () => setLeft(Math.max(0, until - Date.now()))
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [until])
  return until ? left : 0
}

const LockScreen = ({ onUnlock }) => {
  const [attempts, setAttempts] = useState(0)
  const [until, setUntil] = useState(getCooldownUntil)
  const left = useCountdown(until)
  const hasBio = Boolean(readConfig()?.bio)
  const coolingDown = left > 0

  const tryBiometrics = async () => {
    try {
      if (await verifyBiometrics()) {
        haptic('success')
        onUnlock()
      }
    } catch {
      // Cancelled or unavailable: the PIN pad is still there.
    }
  }

  // Offer biometrics straight away (some browsers need a tap; the button covers that).
  useEffect(() => {
    if (hasBio && !getCooldownUntil()) tryBiometrics()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = async (pin) => {
    if (await verifyPin(pin)) {
      haptic('success')
      endCooldown()
      onUnlock()
      return true
    }
    const next = attempts + 1
    if (next >= MAX_ATTEMPTS) {
      startCooldown()
      setUntil(Date.now() + COOLDOWN_MS)
      setAttempts(0)
    } else {
      setAttempts(next)
    }
    return false
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Budgee is locked"
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background px-6 text-foreground"
    >
      <img
        src="/favicon/android-chrome-192x192.png"
        alt=""
        className="size-20 rounded-3xl shadow-float"
      />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Budgee is locked
      </h1>
      <p
        aria-live="polite"
        className={cn(
          'mt-2 mb-8 flex h-8 items-center rounded-full px-4 text-sm transition-colors duration-200',
          coolingDown || attempts > 0
            ? 'bg-[var(--expense-soft)] text-[var(--expense-color)]'
            : 'text-muted-foreground'
        )}
      >
        {coolingDown
          ? `Too many tries. Wait ${Math.ceil(left / 1000)}s.`
          : attempts > 0
            ? `Wrong PIN. ${MAX_ATTEMPTS - attempts} tries left.`
            : 'Enter your PIN to continue.'}
      </p>
      <PinPad
        onComplete={submit}
        disabled={coolingDown}
        extra={
          hasBio && (
            <button
              type="button"
              aria-label="Unlock with biometrics"
              onClick={tryBiometrics}
              className="flex size-[4.5rem] cursor-pointer items-center justify-center rounded-3xl bg-accent-soft text-3xl text-primary outline-none transition-[border-radius] duration-200 active:rounded-full focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              <IconFingerprint aria-hidden="true" />
            </button>
          )
        }
      />
    </div>
  )
}

export default LockScreen
