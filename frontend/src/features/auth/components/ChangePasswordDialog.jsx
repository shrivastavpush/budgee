import { useState } from 'react'
import { api, API_PATHS, setToken } from '@/shared/api'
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
  const [problem, setProblem] = useState(null) // { field, message }

  const problemFor = () => {
    if (!current)
      return { field: 'current', message: 'Enter your current password' }
    if (next.length < MIN_LENGTH)
      return {
        field: 'next',
        message: `New password must be at least ${MIN_LENGTH} characters`,
      }
    if (next !== confirm)
      return { field: 'confirm', message: "The new passwords don't match" }
    return null
  }
  const errorOf = (field) => (problem?.field === field ? problem.message : null)
  const edit =
    (field, set) =>
    ({ target }) => {
      set(target.value)
      if (problem?.field === field) setProblem(null)
    }

  const submit = async (e) => {
    e.preventDefault()
    const found = problemFor()
    setProblem(found)
    if (found) return e.currentTarget.elements[found.field]?.focus()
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
          name="current"
          onChange={edit('current', setCurrent)}
          error={errorOf('current')}
          autoComplete="current-password"
        />
        <Input
          label="New password"
          type="password"
          value={next}
          name="next"
          onChange={edit('next', setNext)}
          error={errorOf('next')}
          autoComplete="new-password"
        />
        <Input
          label="Confirm new password"
          type="password"
          value={confirm}
          name="confirm"
          onChange={edit('confirm', setConfirm)}
          error={errorOf('confirm')}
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
