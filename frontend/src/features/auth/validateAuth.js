import { validateEmail } from '../../shared/utils/helper.js'

// First problem in the sign-in / sign-up form as [field, message], or null.
export const validateAuth = ({ signup, fullName, email, password }) => {
  if (signup && !fullName.trim()) return ['fullName', 'Please enter your name']
  if (!validateEmail(email.trim()))
    return ['email', 'Please enter a valid email address']
  if (!password) return ['password', 'Please enter your password']
  if (signup && password.length < 8)
    return ['password', 'Password must be at least 8 characters']
  return null
}
