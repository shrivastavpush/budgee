import { useContext, useState } from 'react'
import {
  IconCheck,
  IconComputer,
  IconDarkMode,
  IconPalette,
  IconLightMode,
} from '../../../shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import SwitchRow from '@/shared/ui/SwitchRow'
import { cn } from '@/shared/lib/utils'
import { isIconSyncEnabled, setIconSyncEnabled } from '@/shared/pwa/iconPrefs'
import { syncAppIconLazy } from '@/shared/pwa/syncAppIcon'
import { UserContext } from '@/features/auth/context/UserContextValue'
import { useDevice } from '@/app/device/DeviceContext'
import { useTheme } from '../context/useTheme'

const MODES = [
  { value: 'light', label: 'Light', icon: IconLightMode },
  { value: 'dark', label: 'Dark', icon: IconDarkMode },
  { value: 'system', label: 'Auto', icon: IconComputer },
]

const ACCENTS = [
  { value: 'emerald', label: 'Emerald', color: '#127b55' },
  { value: 'cyan', label: 'Cyan', color: '#0c768e' },
  { value: 'blue', label: 'Ocean', color: '#2967d1' },
  { value: 'indigo', label: 'Indigo', color: '#4f46e5' },
  { value: 'violet', label: 'Violet', color: '#7850d2' },
  { value: 'rose', label: 'Rose', color: '#ce2c53' },
  { value: 'orange', label: 'Sunset', color: '#b64c19' },
  { value: 'amber', label: 'Amber', color: '#9b620b' },
  { value: 'slate', label: 'Slate', color: '#475569' },
]

const Label = ({ id, children }) => (
  <p
    id={id}
    className="mt-5 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
  >
    {children}
  </p>
)

export const Appearance = () => {
  const { mode, setMode, accent, setAccent } = useTheme()
  const [iconSync, setIconSync] = useState(isIconSyncEnabled)
  const { user } = useContext(UserContext) ?? {}
  const { isMobileWeb, isPwa } = useDevice()
  // The icon is copied when the app is added to the home screen, so the choice only
  // matters in a phone browser, for someone signed in. An installed app keeps its icon.
  const showIconSync = isMobileWeb && Boolean(user)

  return (
    <div>
      <Label id="theme-mode-label">Theme</Label>
      <SegmentedControl
        label="Theme"
        options={MODES}
        value={mode}
        onChange={setMode}
      />

      <Label id="theme-accent-label">Accent colour</Label>
      <div
        role="radiogroup"
        aria-labelledby="theme-accent-label"
        className="grid grid-cols-3 gap-2"
      >
        {ACCENTS.map(({ value, label, color }) => {
          const selected = accent === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setAccent(value)}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border px-3 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                selected
                  ? 'border-primary bg-accent-soft text-foreground'
                  : 'border-border text-muted-foreground'
              )}
            >
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-xs text-white"
                style={{ background: color }}
              >
                {selected && <IconCheck />}
              </span>
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </div>

      {isPwa && Boolean(user) && (
        <p className="mt-5 rounded-control bg-muted px-4 py-3 text-xs text-muted-foreground">
          The home-screen icon can't change after the app is installed. Remove
          Budgee and add it again to get an icon that matches your theme and
          accent.
        </p>
      )}

      {showIconSync && (
        <div className="mt-5">
          <SwitchRow
            title="Match the app icon"
            description="Icon follows your theme and accent when you add the app to your home screen."
            checked={iconSync}
            onCheckedChange={(next) => {
              setIconSyncEnabled(next)
              setIconSync(next)
              syncAppIconLazy()
            }}
          />
        </div>
      )}
    </div>
  )
}

// Opens the shared bottom-sheet / dialog; no outside-tap popover to mis-hit.
const ThemeControls = ({ compact = false }) => {
  const [open, setOpen] = useState(false)
  const { mode, resolvedMode } = useTheme()

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={compact ? 'icon' : 'default'}
        aria-label="Appearance settings"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <IconPalette aria-hidden="true" className="text-primary" />
        {!compact && <span>Appearance</span>}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          clearOverlay
          className="max-h-[92vh] max-w-[420px] overflow-y-auto"
        >
          <DialogHeader
            icon={IconPalette}
            title="Appearance"
            description={`Using ${resolvedMode} mode${mode === 'system' ? ' (from your device)' : ''}`}
          />
          <Appearance />
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ThemeControls
