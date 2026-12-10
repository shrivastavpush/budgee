import { IconSpinner } from '@/shared/utils/icons.jsx'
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
    className={`w-full ${className || ''}`}
    disabled={disabled || isLoading}
    {...props}
  >
    {isLoading ? (
      <>
        <IconSpinner aria-hidden="true" className="animate-spin" />
        {children}
      </>
    ) : (
      children
    )}
  </UIButton>
)

export default Button
