import { useId, useState } from 'react'
import { FaRegEye, FaRegEyeSlash } from '../utils/icons'
import { Input as UIInput } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'

const Input = ({
  value,
  label,
  onChange,
  placeholder,
  type,
  step,
  min,
  ...rest
}) => {
  const id = useId()
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="mb-4 flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <UIInput
          id={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          step={step}
          min={min}
          type={isPassword ? (showPassword ? 'text' : 'password') : type}
          className={isPassword ? 'pr-11' : undefined}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
            className={`absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-control p-1 text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 ${
              showPassword ? 'text-primary' : 'text-subtle'
            }`}
          >
            {showPassword ? <FaRegEye /> : <FaRegEyeSlash />}
          </button>
        )}
      </div>
    </div>
  )
}

export default Input
