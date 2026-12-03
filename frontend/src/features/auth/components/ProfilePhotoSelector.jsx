import { useRef, useState, useEffect } from 'react'
import { IconUser, IconUpload, IconDelete } from '../../../shared/utils/icons'
import { notify } from '@/shared/utils/notify'

const ProfilePhotoSelector = ({ image, setImage }) => {
  const [prevURL, setPrevURL] = useState(null)

  /* Safe URL generation and cleanup */
  useEffect(() => {
    return () => {
      if (
        prevURL &&
        typeof prevURL === 'string' &&
        prevURL.startsWith('blob:')
      ) {
        URL.revokeObjectURL(prevURL)
      }
    }
  }, [prevURL])

  const inputRef = useRef(null)

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Only allow image files
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg']
    if (!allowedTypes.includes(file.type)) {
      notify.error('Only JPEG, JPG and PNG images are allowed')
      return
    }

    setImage(file)
    const url = URL.createObjectURL(file)
    setPrevURL(url)
  }

  const handleRemoveImage = () => {
    setImage(null)
    setPrevURL(null)

    // Reset file input value so the same file can be selected again
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const onChooseFile = () => {
    inputRef.current.click()
  }

  return (
    <div className="flex justify-center mb-6">
      <input
        type="file"
        accept="image/*"
        ref={inputRef}
        onChange={handleImageChange}
        className="hidden"
      />

      {!image || !prevURL ? (
        <div className="w-20 h-20 flex items-center justify-center bg-accent-soft rounded-full relative">
          <IconUser className="text-4xl text-primary" />

          <button
            type="button"
            className="w-8 h-8 flex items-center justify-center bg-primary rounded-full text-primary-foreground absolute cursor-pointer -bottom-1 -right-1"
            onClick={onChooseFile}
          >
            <IconUpload />
          </button>
        </div>
      ) : (
        <div className="relative">
          <img
            // Always the blob: URL made from the chosen file just above, never typed text.
            src={prevURL}
            alt="profile photo"
            className="w-20 h-20 rounded-full object-cover
                        "
          />

          <button
            type="button"
            className="w-8 h-8 flex items-center justify-center bg-destructive rounded-full text-white absolute cursor-pointer -bottom-1 -right-1"
            onClick={handleRemoveImage}
          >
            <IconDelete />
          </button>
        </div>
      )}
    </div>
  )
}

export default ProfilePhotoSelector
