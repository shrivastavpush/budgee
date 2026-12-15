import { useContext, useState } from 'react'
import { api, API_PATHS } from '@/shared/api'
import { notify } from '@/shared/utils/notify'
import { cn } from '@/shared/lib/utils'
import { IconDelete, IconLock } from '@/shared/utils/icons'
import Modal from '@/shared/ui/Modal'
import Input from '@/shared/ui/Input'
import Button from '@/shared/ui/Button'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/primitives/radio-group'
import { UserContext } from '../context/UserContextValue'
import { useLogout } from '../hooks/useLogout'
import GoogleButton from './GoogleButton'

const CHOICES = [
  {
    mode: 'deactivate',
    icon: IconLock,
    title: 'Deactivate for now',
    text: 'Pause your account and sign out everywhere. Your data is kept, and signing in again turns everything back on.',
  },
  {
    mode: 'delete',
    icon: IconDelete,
    title: 'Delete permanently',
    text: 'Erase your account, transactions, budgets, categories and recurring rules. This cannot be undone.',
  },
]

const PHRASE = 'DELETE'

// Two steps: pick temporary or permanent, then confirm it is you (password, or Google
// for accounts linked to it). Permanent deletion also asks for a typed word.
const CloseAccountDialog = ({ onClose }) => {
  const { user } = useContext(UserContext)
  const [mode, setMode] = useState(null)
  const [step, setStep] = useState('choose')
  const [password, setPassword] = useState('')
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null) // { field, message }
  const permanent = mode === 'delete'
  const logout = useLogout(
    permanent
      ? 'Your account and data were deleted'
      : 'Your account is paused. Sign in anytime to turn it back on.'
  )

  const send = async (proof) => {
    if (permanent && typed.trim() !== PHRASE) {
      setProblem({ field: 'typed', message: `Type ${PHRASE} to confirm` })
      return document.getElementById('close-typed')?.focus()
    }
    setBusy(true)
    try {
      await api.post(
        API_PATHS.AUTH.CLOSE_ACCOUNT,
        { mode, ...proof },
        proof.code
          ? { headers: { 'X-Requested-With': 'XmlHttpRequest' } }
          : undefined
      )
      logout()
    } catch (error) {
      notify.error(error, "Couldn't update your account")
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    if (!password) {
      setProblem({ field: 'password', message: 'Enter your password' })
      return document.getElementById('close-password')?.focus()
    }
    send({ password })
  }

  return (
    <Modal
      isOpen
      onClose={busy ? () => {} : onClose}
      icon={IconDelete}
      title={step === 'choose' ? 'Close your account' : 'Confirm it’s you'}
      description={
        step === 'choose'
          ? 'Choose what should happen to your account.'
          : permanent
            ? 'Everything will be erased immediately.'
            : 'Your data stays safe while the account is paused.'
      }
    >
      {step === 'choose' ? (
        <div>
          <RadioGroup
            value={mode ?? ''}
            onValueChange={setMode}
            orientation="vertical"
            aria-label="Close account"
            className="space-y-3"
          >
            {CHOICES.map(({ mode: m, icon: Icon, title, text }) => (
              <RadioGroupItem
                key={m}
                value={m}
                className={cn(
                  'state-layer flex w-full cursor-pointer items-start gap-3 rounded-control border p-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                  mode === m
                    ? m === 'delete'
                      ? 'border-destructive bg-destructive/5'
                      : 'border-primary bg-accent-soft'
                    : 'border-border'
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 text-xl',
                    m === 'delete' ? 'text-destructive' : 'text-primary'
                  )}
                />
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {text}
                  </span>
                </span>
              </RadioGroupItem>
            ))}
          </RadioGroup>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant={permanent ? 'danger' : 'primary'}
              disabled={!mode}
              onClick={() => setStep('confirm')}
            >
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          {permanent && (
            <Input
              label={`Type ${PHRASE} to confirm`}
              value={typed}
              id="close-typed"
              error={problem?.field === 'typed' ? problem.message : null}
              onChange={({ target }) => {
                setTyped(target.value)
                setProblem(null)
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          )}
          <Input
            label="Password"
            type="password"
            value={password}
            id="close-password"
            error={problem?.field === 'password' ? problem.message : null}
            onChange={({ target }) => {
              setPassword(target.value)
              setProblem(null)
            }}
            autoComplete="current-password"
          />
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setStep('choose')}
            >
              Back
            </Button>
            <Button
              type="submit"
              variant={permanent ? 'danger' : 'primary'}
              isLoading={busy}
            >
              {permanent ? 'Delete account' : 'Deactivate'}
            </Button>
          </div>
          {user?.googleLinked && (
            <GoogleButton onCode={(code) => send({ code })} />
          )}
        </form>
      )}
    </Modal>
  )
}

export default CloseAccountDialog
