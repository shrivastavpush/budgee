import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import Input from '@/shared/ui/Input'
import Button from '@/shared/ui/Button'
import ProfilePhotoSelector from './ProfilePhotoSelector'
import { validateEmail } from '@/shared/utils/helper'
import { setToken } from '@/shared/utils/tokenStore'
import axiosInstance from '@/shared/utils/axiosInstance'
import { API_PATHS } from '@/shared/utils/apiPaths'
import uploadImage from '@/shared/utils/uploadImage'
import { UserContext } from '../context/UserContextValue'

// One form for both modes: sign-up just adds name + photo on top of login.
const AuthForm = ({ mode }) => {
  const signup = mode === 'signup'
  const [profilePic, setProfilePic] = useState(null)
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
    if (!password) return 'Please enter the password'
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const problem = validate()
    if (problem) return toast.error(problem)

    setIsLoading(true)
    try {
      const { data } = await axiosInstance.post(
        signup ? API_PATHS.AUTH.REGISTER : API_PATHS.AUTH.LOGIN,
        signup
          ? { fullName: fullName.trim(), email: email.trim(), password }
          : { email: email.trim(), password }
      )
      if (!data.token) return
      setToken(data.token)
      let user = data.user
      // Upload needs auth, so it happens right after registration.
      if (signup && profilePic) {
        try {
          const { imageUrl } = await uploadImage(profilePic)
          user = { ...user, profileImageUrl: imageUrl }
        } catch {
          toast.error('Profile photo upload failed. You can retry later.')
        }
      }
      updateUser(user)
      navigate('/dashboard', { replace: true }) // Back must not return to the login screen
      toast.success(signup ? 'Signup successful' : 'Login successful')
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Something went wrong. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {signup && (
        <>
          <ProfilePhotoSelector image={profilePic} setImage={setProfilePic} />
          <Input
            value={fullName}
            onChange={({ target }) => setFullName(target.value)}
            label="Full Name"
            placeholder="Enter your name"
            type="text"
            autoComplete="name"
          />
        </>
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
  )
}

export default AuthForm
