import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import { LuWalletMinimal } from '@/shared/utils/icons'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import AuthForm from './AuthForm'

const MODES = [
  { value: 'login', label: 'Sign in' },
  { value: 'signup', label: 'Sign up' },
]

const COPY = {
  login: ['Welcome back', 'Sign in to pick up where you left off.'],
  signup: [
    'Create your account',
    'Get a clearer view of your money, starting today.',
  ],
}

const CLOSE_MS = 200

// Same shell as the transaction dialog: title, description, segmented switch, form.
// Parent owns routing: mode comes from the URL, onClose navigates home.
const AuthModal = ({ mode, onModeChange, onClose }) => {
  const [open, setOpen] = useState(true)
  const [title, description] = COPY[mode]

  // Let the CSS exit animation play, then let the parent unmount us.
  const handleOpenChange = (next) => {
    if (next) return
    setOpen(false)
    setTimeout(onClose, CLOSE_MS)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} historyBack={false}>
      <DialogContent
        className="max-h-[92vh] max-w-[460px] overflow-y-auto"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader
          icon={LuWalletMinimal}
          title={title}
          description={description}
        />

        <SegmentedControl
          label="Account"
          options={MODES}
          value={mode}
          onChange={onModeChange}
          className="mt-5"
        />

        <div className="mt-5">
          <AuthForm key={mode} mode={mode} />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AuthModal
