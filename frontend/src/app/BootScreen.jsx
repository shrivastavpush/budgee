import { IconSpinner } from '@/shared/utils/icons'

// Launch screen: always black, with the mascot and the app's spinner, in every theme.
// Mirrors the `.boot` block in index.html so React taking over doesn't flicker.
const BootScreen = () => (
  <div
    className="fixed inset-0 flex flex-col items-center justify-center gap-7 bg-black"
    role="status"
    aria-label="Loading Budgee"
  >
    <img src="/boot-mascot.webp" alt="" width="128" height="128" />
    <IconSpinner className="size-7 animate-spin text-[var(--accent)]" />
  </div>
)

export default BootScreen
