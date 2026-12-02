import { useState } from 'react'
import SegmentedControl from '@/shared/ui/SegmentedControl'
import { useMotionPref } from '@/shared/utils/useMotionPref'
import {
  getHapticLevel,
  haptic,
  hapticSupport,
  setHapticLevel,
} from '@/shared/utils/haptics'

const MOTION = [
  { value: 'system', label: 'Auto' },
  { value: 'full', label: '60 fps' },
  { value: 'lite', label: '30 fps' },
  { value: 'reduced', label: 'Minimal' },
]
const MOTION_HELP = {
  system: "Follows your phone's Reduce Motion setting.",
  full: 'Springs, bounce and rubber-band physics at full frame rate.',
  lite: 'Capped at 30 fps, no bounce, no blur. Easier on battery and older phones.',
  reduced: 'No movement, just quick fades.',
}

const HAPTICS = [
  { value: 'off', label: 'Off' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'strong', label: 'Strong' },
]
// iPhones have one tap strength, so the choice is just on or off.
const HAPTICS_IOS = [
  { value: 'off', label: 'Off' },
  { value: 'medium', label: 'On' },
]

const Label = ({ children }) => (
  <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
    {children}
  </p>
)

const FeelSettings = () => {
  const [motion, setMotion] = useMotionPref()
  const [level, setLevel] = useState(getHapticLevel)
  const support = hapticSupport()

  const changeLevel = (next) => {
    setHapticLevel(next)
    setLevel(next)
    haptic('success') // a sample of the new strength
  }

  return (
    <div className="space-y-5">
      <div>
        <Label>Animation</Label>
        <SegmentedControl
          label="Animation"
          options={MOTION}
          value={motion}
          onChange={setMotion}
        />
        <p className="mt-2 text-xs text-muted-foreground">
          {MOTION_HELP[motion]}
        </p>
      </div>

      {support !== 'none' && (
        <div>
          <Label>Haptics</Label>
          <SegmentedControl
            label="Haptic strength"
            options={support === 'ios' ? HAPTICS_IOS : HAPTICS}
            value={support === 'ios' && level !== 'off' ? 'medium' : level}
            onChange={changeLevel}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Taps, swipes, saves and errors each have their own feel.
          </p>
        </div>
      )}
    </div>
  )
}

export default FeelSettings
