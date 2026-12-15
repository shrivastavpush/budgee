import { IconEye, IconEyeOff } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import { usePrivacy } from './usePrivacy'

// Eye button for the top bar: hides or reveals every amount in the app.
const PrivacyToggle = () => {
  const { hidden, toggle } = usePrivacy()
  const Icon = hidden ? IconEyeOff : IconEye
  const label = hidden ? 'Show amounts' : 'Hide amounts'

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      aria-pressed={hidden}
      title={label}
      onClick={toggle}
      className={
        hidden
          ? 'border-transparent bg-foreground text-background'
          : 'text-muted-foreground'
      }
    >
      <Icon aria-hidden="true" />
    </Button>
  )
}

export default PrivacyToggle
