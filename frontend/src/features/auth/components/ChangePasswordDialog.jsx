import { useState } from 'react'
import api from '@/shared/utils/apiClient'
import { API_PATHS } from '@/shared/utils/apiPaths'
import { setToken } from '@/shared/utils/tokenStore'
import { act, notify } from '@/shared/utils/notify'
import { IconLock } from '@/shared/utils/icons'
import Modal from '@/shared/ui/Modal'
import Input from '@/shared/ui/Input'
import Button from '@/shared/ui/Button'

const MIN_LENGTH = 8

// Needs the current password. Other devices are signed out; this one stays signed in.
const ChangePasswordDialog = ({ onClose }) => {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!current) return notify.error('Enter your current password')
    if (next.length < MIN_LENGTH)
      return notify.error(
        `New password must be at least ${MIN_LENGTH} characters`
      )
    if (next !== confirm) return notify.error("The new passwords don't match")
    setBusy(true)
    const { ok, data } = await act(
      () =>
        api.post(API_PATHS.AUTH.CHANGE_PASSWORD, {
          currentPassword: current,
          newPassword: next,
        }),
      {
        success: 'Password changed. Other devices were signed out.',
        failure: "Couldn't change your password",
      }
    )
    setBusy(false)
    if (ok) {
      setToken(data.data.token) // this device keeps its session
      onClose()
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      icon={IconLock}
      title="Change password"
      description="You'll stay signed in here; other devices will need to sign in again."
    >
      <form onSubmit={submit} noValidate>
        <Input
          label="Current password"
          type="password"
          value={current}
          onChange={({ target }) => setCurrent(target.value)}
          autoComplete="current-password"
        />
        <Input
          label="New password"
          type="password"
          value={next}
          onChange={({ target }) => setNext(target.value)}
          autoComplete="new-password"
        />
        <Input
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={({ target }) => setConfirm(target.value)}
          autoComplete="new-password"
        />
        <Button type="submit" isLoading={busy}>
          Change password
        </Button>
      </form>
    </Modal>
  )
}

export default ChangePasswordDialog
