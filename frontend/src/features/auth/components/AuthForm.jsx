import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { notify } from '@/shared/utils/notify'
import Input from '@/shared/ui/Input'
import Button from '@/shared/ui/Button'
import { validateEmail } from '@/shared/utils/helper'
import { api, API_PATHS, setToken } from '@/shared/api'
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

  const [problem, setProblem] = useState(null) // { field, message } of the first invalid field

  // Returns the first problem as [field, message], or null.
  const validate = () => {
    if (signup && !fullName.trim())
      return ['fullName', 'Please enter your name']
    if (!validateEmail(email.trim()))
      return ['email', 'Please enter a valid email address']
    if (!password) return ['password', 'Please enter your password']
    if (signup && password.length < 8)
      return ['password', 'Password must be at least 8 characters']
    return null
  }
  const fieldError = (field) =>
    problem?.field === field ? problem.message : null
  const edit =
    (field, set) =>
    ({ target }) => {
      set(target.value)
      if (problem?.field === field) setProblem(null)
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
    const found = validate()
    if (found) {
      setProblem({ field: found[0], message: found[1] })
      // Move focus to the offending field so keyboard and screen-reader users land on it.
      return e.currentTarget.elements[found[0]]?.focus()
    }
    setProblem(null)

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
            name="fullName"
            onChange={edit('fullName', setFullName)}
            error={fieldError('fullName')}
            label="Full Name"
            placeholder="Enter your name"
            type="text"
            autoComplete="name"
          />
        )}
        <Input
          value={email}
          name="email"
          onChange={edit('email', setEmail)}
          error={fieldError('email')}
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
          name="password"
          onChange={edit('password', setPassword)}
          error={fieldError('password')}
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
