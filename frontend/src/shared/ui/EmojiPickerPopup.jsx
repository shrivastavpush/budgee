import { useState } from 'react'
import EmojiPicker from 'emoji-picker-react'
import { LuImage, LuX } from '../utils/icons'

const EmojiPickerPopup = ({ icon, onSelect }) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="mb-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex cursor-pointer items-center gap-3 rounded-xl text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <span className="flex size-12 items-center justify-center overflow-hidden rounded-xl bg-muted text-xl text-muted-foreground">
          {icon ? <img src={icon} alt="" className="size-8" /> : <LuImage />}
        </span>
        {icon ? 'Change icon' : 'Pick an icon'}
      </button>

      {isOpen && (
        <div className="relative mt-3">
          <button
            type="button"
            aria-label="Close emoji picker"
            className="absolute -top-2 -right-2 z-10 flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-lg"
            onClick={() => setIsOpen(false)}
          >
            <LuX />
          </button>
          <EmojiPicker
            open={isOpen}
            width="100%"
            height={340}
            emojiStyle="apple"
            onEmojiClick={(emoji) => {
              onSelect(emoji?.imageUrl || '')
              setIsOpen(false)
            }}
          />
        </div>
      )}
    </div>
  )
}

export default EmojiPickerPopup
