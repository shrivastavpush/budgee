import { useState } from 'react'
import { IconEye, IconEyeOff } from '@/shared/utils/icons.jsx'
import { TextField } from '@/shared/ui/primitives/text-field'

// Labelled field used by the sign-in forms and the date-range filter; adds a
// show/hide toggle for passwords.
const Input = ({ label, type, ...rest }) => {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'

  return (
    <TextField
      label={label}
      className="mb-4"
      type={isPassword ? (showPassword ? 'text' : 'password') : type}
      {...rest}
    >
      {isPassword && (
        <button
          type="button"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
          onClick={() => setShowPassword((v) => !v)}
          className={`absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 ${
            showPassword ? 'text-primary' : 'text-subtle'
          }`}
        >
          {showPassword ? <IconEye /> : <IconEyeOff />}
        </button>
      )}
    </TextField>
  )
}

export default Input
