import { useRef, useEffect } from 'react'
import { IconUser, IconUpload, IconDelete } from '@/shared/utils/icons.jsx'
import { notify } from '@/shared/utils/notify'

const PREVIEW = 160 // canvas pixels (shown at 80 CSS px, sharp on 2x screens)

const ProfilePhotoSelector = ({ image, setImage }) => {
  const canvasRef = useRef(null)

  // The preview is painted from the picked file onto a canvas (cover-cropped), so no
  // URL string is ever built from the file or put into the page.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!image || !canvas || !('createImageBitmap' in window)) return
    let cancelled = false
    createImageBitmap(image)
      .then((bitmap) => {
        if (cancelled) return bitmap.close()
        const side = Math.min(bitmap.width, bitmap.height)
        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, PREVIEW, PREVIEW)
        ctx.drawImage(
          bitmap,
          (bitmap.width - side) / 2,
          (bitmap.height - side) / 2,
          side,
          side,
          0,
          0,
          PREVIEW,
          PREVIEW
        )
        bitmap.close()
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [image])

  const inputRef = useRef(null)

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Only allow image files
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg']
    if (!allowedTypes.includes(file.type)) {
      notify.error('Only JPG and PNG images are allowed')
      return
    }

    setImage(file)
  }

  const handleRemoveImage = () => {
    setImage(null)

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

      {!image ? (
        <div className="w-20 h-20 flex items-center justify-center bg-accent-soft rounded-full relative">
          <IconUser className="text-4xl text-primary" />

          <button
            type="button"
            aria-label="Upload profile photo"
            className="w-8 h-8 before:absolute before:-inset-2 flex items-center justify-center bg-primary rounded-full text-primary-foreground absolute cursor-pointer -bottom-1 -right-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            onClick={onChooseFile}
          >
            <IconUpload />
          </button>
        </div>
      ) : (
        <div className="relative">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Selected profile photo"
            width={PREVIEW}
            height={PREVIEW}
            className="size-20 rounded-full bg-accent-soft"
          />

          <button
            type="button"
            aria-label="Remove profile photo"
            className="w-8 h-8 before:absolute before:-inset-2 flex items-center justify-center bg-destructive rounded-full text-destructive-foreground absolute cursor-pointer -bottom-1 -right-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
