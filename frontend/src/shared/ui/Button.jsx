import { LuLoader } from '../utils/icons'
import { Button as UIButton } from '@/shared/ui/primitives/button'

// App-level wrapper: full-width by default, adds an isLoading state.
const variantMap = {
  primary: 'default',
  secondary: 'secondary',
  danger: 'destructive',
  outline: 'outline',
}

const Button = ({
  children,
  isLoading,
  className,
  variant = 'primary',
  disabled,
  ...props
}) => (
  <UIButton
    variant={variantMap[variant] || 'default'}
    className={`w-full py-3 ${className || ''}`}
    disabled={disabled || isLoading}
    {...props}
  >
    {isLoading ? (
      <>
        <LuLoader className="animate-spin" />
        <span>Loading...</span>
      </>
    ) : (
      children
    )}
  </UIButton>
)

export default Button
