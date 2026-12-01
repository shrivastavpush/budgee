import { useEffect, useState } from 'react'
import { notify } from '@/shared/utils/notify'
import { LuLock } from '@/shared/utils/icons'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import { Button } from '@/shared/ui/primitives/button'
import { Select } from '@/shared/ui/primitives/select'
import { Label } from '@/shared/ui/primitives/label'
import PinPad from './PinPad'
import { useLock } from './LockContext'
import {
  TIMEOUTS,
  biometricsAvailable,
  disableBiometrics,
  enrollBiometrics,
  savePin,
  setTimeoutMs,
} from './lockStore'

// Turn the app lock on/off, change the PIN, choose the delay, enable biometrics.
const LockSettings = ({ open, onClose }) => {
  const { enabled, config, refresh, lockNow, disable } = useLock()
  const [step, setStep] = useState('main') // main | pin | confirm
  const [firstPin, setFirstPin] = useState('')
  const [bioSupported, setBioSupported] = useState(false)

  useEffect(() => {
    if (open) biometricsAvailable().then(setBioSupported)
  }, [open])

  const close = () => {
    setStep('main')
    setFirstPin('')
    onClose()
  }

  const choosePin = async (pin) => {
    setFirstPin(pin)
    setStep('confirm')
    return true
  }
  const confirmPin = async (pin) => {
    if (pin !== firstPin) {
      notify.error('The PINs did not match. Try again.')
      setStep('pin')
      return false
    }
    await savePin(pin)
    refresh()
    notify.success(enabled ? 'PIN changed' : 'App lock is on')
    setStep('main')
    return true
  }

  const toggleBiometrics = async () => {
    try {
      if (config?.bio) disableBiometrics()
      else {
        await enrollBiometrics()
        notify.success('Biometric unlock is on')
      }
      refresh()
    } catch {
      notify.error('Could not set up biometrics on this device.')
    }
  }

  const header =
    step === 'pin'
      ? ['Choose a PIN', 'Pick 4 digits you will remember.']
      : step === 'confirm'
        ? ['Repeat the PIN', 'Enter the same 4 digits again.']
        : [
            'App lock',
            enabled
              ? 'Budgee asks for your PIN when you come back to it.'
              : 'Ask for a PIN before anyone can see your money.',
          ]

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader icon={LuLock} title={header[0]} description={header[1]} />

        <div className="mt-6">
          {step === 'pin' && <PinPad key="pin" onComplete={choosePin} />}
          {step === 'confirm' && (
            <PinPad key="confirm" onComplete={confirmPin} />
          )}

          {step === 'main' && !enabled && (
            <Button onClick={() => setStep('pin')}>Set a PIN</Button>
          )}

          {step === 'main' && enabled && (
            <div className="space-y-5">
              <div>
                <Label htmlFor="lock-timeout" className="mb-2">
                  Lock
                </Label>
                <Select
                  id="lock-timeout"
                  value={config?.timeoutMs ?? 60_000}
                  onChange={(e) => {
                    setTimeoutMs(Number(e.target.value))
                    refresh()
                  }}
                >
                  {TIMEOUTS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>

              {bioSupported && (
                <Button
                  variant="outline"
                  onClick={toggleBiometrics}
                  aria-pressed={Boolean(config?.bio)}
                >
                  Face ID / fingerprint: {config?.bio ? 'On' : 'Off'}
                </Button>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={() => setStep('pin')}>
                  Change PIN
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    close()
                    lockNow()
                  }}
                >
                  Lock now
                </Button>
              </div>

              <Button
                variant="danger"
                onClick={() => {
                  disable()
                  notify.neutral('App lock is off')
                  close()
                }}
              >
                Turn off app lock
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default LockSettings
