// The short-lived access token lives only in memory: unlike localStorage it is
// never written to disk, so it can't be read back from storage later. On reload
// the session is restored from the httpOnly refresh cookie (bootstrapSession in
// axiosInstance).
//
// `budgee-session` is NOT a credential, just a "this browser has signed in"
// hint so signed-out visitors skip the refresh round-trip and see the landing
// page immediately (the API may be waking from a cold start).
const HINT_KEY = 'budgee-session'
let accessToken = null

export const getToken = () => accessToken
export const hasToken = () => accessToken !== null

export const setToken = (token) => {
  accessToken = token || null
  if (accessToken) localStorage.setItem(HINT_KEY, '1')
}

export const clearToken = () => {
  accessToken = null
  localStorage.removeItem(HINT_KEY)
}

export const hasSessionHint = () => localStorage.getItem(HINT_KEY) === '1'
