import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notify } from '@/shared/utils/notify'
import Input from '@/shared/ui/Input'
import Button from '@/shared/ui/Button'
import { validateEmail } from '@/shared/utils/helper'
import { setToken } from '@/shared/utils/tokenStore'
import api from '@/shared/utils/apiClient'
import { API_PATHS } from '@/shared/utils/apiPaths'
import GoogleButton from './GoogleButton'
import { UserContext } from '../context/UserContextValue'

// One form for both modes: sign-up just adds a name on top of login.
// Google's sign-in popup is unreliable inside an installed iOS app, so sign-in there is
// email only. (iOS-only property: true when launched from the home screen.)
const googleBlocked = () => window.navigator.standalone === true

const AuthForm = ({ mode }) => {
  const signup = mode === 'signup'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { updateUser } = useContext(UserContext)
  const navigate = useNavigate()

  const validate = () => {
    if (signup && !fullName.trim()) return 'Please enter your name'
    if (!validateEmail(email.trim()))
      return 'Please enter a valid email address'
    if (signup && password.length < 8)
      return 'Password must be at least 8 characters'
    if (!password) return 'Please enter your password'
    return null
  }

  // Same landing for every way of signing in.
  const startSession = (data, message) => {
    setToken(data.token)
    updateUser(data.user)
    navigate('/dashboard', { replace: true }) // Back must not return to the login screen
    notify.success(message)
  }

  const handleGoogle = async (code) => {
    try {
      const res = await api.post(
        API_PATHS.AUTH.GOOGLE,
        { code },
        { headers: { 'X-Requested-With': 'XmlHttpRequest' } }
      )
      if (res.data.token) {
        startSession(
          res.data,
          res.data.reactivated
            ? 'Welcome back! Your account is active again'
            : res.status === 201
              ? 'Signup successful'
              : 'Login successful'
        )
      }
    } catch (error) {
      notify.error(error, 'Google sign-in failed. Please try again')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const problem = validate()
    if (problem) return notify.error(problem)

    setIsLoading(true)
    try {
      const { data } = await api.post(
        signup ? API_PATHS.AUTH.REGISTER : API_PATHS.AUTH.LOGIN,
        signup
          ? { fullName: fullName.trim(), email: email.trim(), password }
          : { email: email.trim(), password }
      )
      if (!data.token) return
      startSession(
        data,
        data.reactivated
          ? 'Welcome back! Your account is active again'
          : signup
            ? 'Signup successful'
            : 'Login successful'
      )
    } catch (error) {
      notify.error(error, 'Something went wrong. Please try again')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate>
        {signup && (
          <Input
            value={fullName}
            onChange={({ target }) => setFullName(target.value)}
            label="Full Name"
            placeholder="Enter your name"
            type="text"
            autoComplete="name"
          />
        )}
        <Input
          value={email}
          onChange={({ target }) => setEmail(target.value)}
          label="Email Address"
          placeholder="email@example.com"
          type="text"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <Input
          value={password}
          onChange={({ target }) => setPassword(target.value)}
          label="Password"
          placeholder="Min 8 Characters"
          type="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
        />
        <Button type="submit" isLoading={isLoading}>
          {signup ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      {!googleBlocked() && <GoogleButton onCode={handleGoogle} />}
    </>
  )
}

export default AuthForm
