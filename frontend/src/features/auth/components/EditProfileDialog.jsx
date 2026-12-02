import { useContext, useState } from 'react'
import api from '@/shared/utils/apiClient'
import { API_PATHS } from '@/shared/utils/apiPaths'
import uploadImage from '@/shared/utils/uploadImage'
import { act, notify } from '@/shared/utils/notify'
import { IconUser } from '@/shared/utils/icons'
import Modal from '@/shared/ui/Modal'
import Input from '@/shared/ui/Input'
import Button from '@/shared/ui/Button'
import { UserContext } from '../context/UserContextValue'
import ProfilePhotoSelector from './ProfilePhotoSelector'

// Name and photo. The email is the account's identity, so it is shown but locked.
const EditProfileDialog = ({ onClose }) => {
  const { user, setProfile } = useContext(UserContext)
  const [name, setName] = useState(user.fullName ?? '')
  // A saved photo's URL, a newly chosen File, or null (none / removed).
  const [image, setImage] = useState(user.profileImageUrl ?? null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) {
      notify.error('Enter your name')
      return
    }
    setBusy(true)
    const { ok, data } = await act(
      async () => {
        // The upload saves the new photo on the account itself.
        if (image instanceof File) await uploadImage(image)
        return api.patch(API_PATHS.AUTH.UPDATE_PROFILE, {
          fullName: name.trim(),
          ...(!image && user.profileImageUrl && { profileImageUrl: null }),
        })
      },
      { success: 'Profile updated', failure: "Couldn't update your profile" }
    )
    setBusy(false)
    if (ok) {
      setProfile(data.data)
      onClose()
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      icon={IconUser}
      title="Edit profile"
      description="Your name and photo."
    >
      <form onSubmit={submit} noValidate>
        <ProfilePhotoSelector image={image} setImage={setImage} />
        <Input
          label="Full name"
          value={name}
          onChange={({ target }) => setName(target.value)}
          autoComplete="name"
          maxLength={100}
        />
        <Input
          label="Email address"
          value={user.email}
          disabled
          readOnly
          aria-describedby="email-note"
        />
        <p id="email-note" className="-mt-2 mb-4 text-xs text-muted-foreground">
          Your email is your sign-in and can't be changed.
        </p>
        <Button type="submit" isLoading={busy}>
          Save changes
        </Button>
      </form>
    </Modal>
  )
}

export default EditProfileDialog
