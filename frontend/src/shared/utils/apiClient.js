import { API_PATHS, BASE_URL } from './apiPaths'
import { createApiClient } from './apiClientCore'
import { clearToken, getToken, hasSessionHint, setToken } from './tokenStore'

const AUTH_URLS = [
  API_PATHS.AUTH.LOGIN,
  API_PATHS.AUTH.GOOGLE,
  API_PATHS.AUTH.REGISTER,
  API_PATHS.AUTH.REFRESH,
  API_PATHS.AUTH.LOGOUT,
]

// Single in-flight refresh shared by all requests that hit a 401 together.
let refreshPromise = null
const refreshAccessToken = () => {
  refreshPromise ??= api
    .raw('post', API_PATHS.AUTH.REFRESH, { data: {} })
    .then((res) => {
      setToken(res.data.token)
      return res.data.token
    })
    .finally(() => {
      refreshPromise = null
    })
  return refreshPromise
}

// The one HTTP client for the app (see apiClientCore for what it supports).
const api = createApiClient({
  baseURL: BASE_URL,
  timeout: 10000,
  getToken,
  refresh: refreshAccessToken,
  isAuthUrl: (url) => AUTH_URLS.includes(url),
  onUnauthorized: () => {
    const path = window.location.pathname
    if (path !== '/login' && path !== '/signup') {
      clearToken()
      window.location.href = '/login'
    }
  },
})

// Restores the session on page load from the httpOnly refresh cookie.
// Resolves true when an access token is available afterwards.
export const bootstrapSession = async () => {
  // Tokens used to live in localStorage; drop any left over from older versions.
  localStorage.removeItem('token')
  if (getToken()) return true
  if (!hasSessionHint()) return false // signed-out visitor: no API call needed
  try {
    await refreshAccessToken()
    return true
  } catch (error) {
    if (error.response?.status === 401) {
      clearToken()
      return false
    }
    throw error
  }
}

export default api
