import { useEffect, useState } from 'react'
import { LuFingerprint } from '@/shared/utils/icons'
import { haptic } from '@/shared/utils/haptics'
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
        className="size-16 rounded-[22%] shadow-float"
      />
      <h1 className="mt-4 text-xl font-semibold tracking-tight">
        Budgee is locked
      </h1>
      <p className="mt-1 mb-8 h-5 text-sm text-muted-foreground">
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
              className="flex size-16 cursor-pointer items-center justify-center rounded-full text-3xl text-primary outline-none active:bg-muted"
            >
              <LuFingerprint aria-hidden="true" />
            </button>
          )
        }
      />
    </div>
  )
}

export default LockScreen
