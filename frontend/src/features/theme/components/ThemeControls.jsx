import { useState } from 'react'
import {
  IconCheck,
  IconComputer,
  IconDarkMode,
  IconPalette,
  IconLightMode,
} from '@/shared/utils/icons.jsx'
import { Button } from '@/shared/ui/primitives/button'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/primitives/radio-group'
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/shared/ui/primitives/dialog'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { cn } from '@/shared/lib/utils'
import { useTheme } from '../context/useTheme'
import { MODAL_SIZE } from '@/shared/ui/layoutStyle'

const MODES = [
  { value: 'light', label: 'Light', icon: IconLightMode },
  { value: 'dark', label: 'Dark', icon: IconDarkMode },
  { value: 'system', label: 'Auto', icon: IconComputer },
]

const ACCENTS = [
  { value: 'emerald', label: 'Emerald', color: '#07784e' },
  { value: 'blue', label: 'Ocean', color: '#2967d1' },
  { value: 'violet', label: 'Violet', color: '#7850d2' },
  { value: 'rose', label: 'Rose', color: '#ce2c53' },
  { value: 'amber', label: 'Amber', color: '#8f5a08' },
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
      <RadioGroup
        value={accent}
        onValueChange={setAccent}
        orientation="horizontal"
        aria-labelledby="theme-accent-label"
        className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3"
      >
        {ACCENTS.map(({ value, label, color }) => {
          const selected = accent === value
          return (
            <RadioGroupItem
              key={value}
              value={value}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-2 rounded-control border px-2.5 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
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
            </RadioGroupItem>
          )
        })}
      </RadioGroup>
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
        <DialogContent clearOverlay className={MODAL_SIZE}>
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
