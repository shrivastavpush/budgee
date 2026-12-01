import { useState } from 'react'
import {
  LuCheck,
  LuMonitor,
  LuMoon,
  LuPalette,
  LuSun,
} from '../../../shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { cn } from '@/shared/lib/utils'
import { isIconSyncEnabled, setIconSyncEnabled } from '@/shared/pwa/iconPrefs'
import { syncAppIconLazy } from '@/shared/pwa/syncAppIcon'
import { useTheme } from '../context/useTheme'

const MODES = [
  { value: 'light', label: 'Light', icon: LuSun },
  { value: 'dark', label: 'Dark', icon: LuMoon },
  { value: 'system', label: 'Auto', icon: LuMonitor },
]

const DARK_STYLES = [
  { value: 'soft', label: 'Soft' },
  { value: 'midnight', label: 'Midnight' },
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

const Appearance = () => {
  const {
    mode,
    setMode,
    resolvedMode,
    accent,
    setAccent,
    darkStyle,
    setDarkStyle,
  } = useTheme()
  const [iconSync, setIconSync] = useState(isIconSyncEnabled)

  return (
    <div>
      <Label id="theme-mode-label">Theme</Label>
      <SegmentedControl
        label="Theme"
        options={MODES}
        value={mode}
        onChange={setMode}
        className="[&_button]:min-h-11"
      />

      {resolvedMode === 'dark' && (
        <>
          <Label>Dark style</Label>
          <SegmentedControl
            label="Dark style"
            options={DARK_STYLES}
            value={darkStyle}
            onChange={setDarkStyle}
            className="[&_button]:min-h-11"
          />
        </>
      )}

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
                'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-3 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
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
                {selected && <LuCheck />}
              </span>
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={iconSync}
        onClick={() => {
          const next = !iconSync
          setIconSyncEnabled(next)
          setIconSync(next)
          syncAppIconLazy()
        }}
        className="mt-5 flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-border px-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <span>
          <span className="block text-sm font-medium">Match the app icon</span>
          <span className="block text-xs text-muted-foreground">
            Icon follows your theme and accent when you add the app to your home
            screen.
          </span>
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'relative h-6 w-11 shrink-0 rounded-full',
            iconSync ? 'bg-primary' : 'bg-border'
          )}
        >
          <span
            className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200"
            style={{ transform: iconSync ? 'translateX(20px)' : undefined }}
          />
        </span>
      </button>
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
        <LuPalette aria-hidden="true" className="text-primary" />
        {!compact && <span>Appearance</span>}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          clearOverlay
          className="max-h-[92vh] max-w-[420px] overflow-y-auto"
        >
          <DialogHeader
            icon={LuPalette}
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
