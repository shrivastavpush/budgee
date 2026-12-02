import { IconSmartphone } from '@/shared/utils/icons'
import { Button } from '@/shared/ui/primitives/button'
import { usePwaInstall } from './usePwaInstall'

// "Install app" button; renders nothing when the app can't be installed
// (already installed, or the browser doesn't support it).
const InstallButton = ({ variant = 'outline', size = 'sm', className }) => {
  const { canInstall, install } = usePwaInstall()
  if (!canInstall) return null
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={install}
    >
      <IconSmartphone aria-hidden="true" /> Install app
    </Button>
  )
}

export default InstallButton
