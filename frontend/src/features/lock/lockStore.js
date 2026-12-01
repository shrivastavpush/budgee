import { checkPin, makePinRecord } from './pin.js'

const KEY = 'budgee-lock'
const COOLDOWN_KEY = 'budgee-lock-cooldown'
export const TIMEOUTS = [
  { value: 0, label: 'Immediately' },
  { value: 60_000, label: 'After 1 minute' },
  { value: 300_000, label: 'After 5 minutes' },
]
export const MAX_ATTEMPTS = 5
export const COOLDOWN_MS = 30_000

const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const fromB64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
const random = (n) => crypto.getRandomValues(new Uint8Array(n))

export const readConfig = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}
const writeConfig = (config) =>
  config
    ? localStorage.setItem(KEY, JSON.stringify(config))
    : localStorage.removeItem(KEY)

export const savePin = async (pin) => {
  const current = readConfig()
  writeConfig({
    timeoutMs: 60_000,
    bio: null,
    ...current,
    pin: await makePinRecord(pin),
  })
}
export const setTimeoutMs = (timeoutMs) =>
  writeConfig({ ...readConfig(), timeoutMs })
export const clearLock = () => {
  writeConfig(null)
  localStorage.removeItem(COOLDOWN_KEY)
}
export const verifyPin = (pin) => checkPin(pin, readConfig()?.pin)

// Cooldown after too many wrong PINs (survives a reload).
export const getCooldownUntil = () =>
  Number(localStorage.getItem(COOLDOWN_KEY)) || 0
export const startCooldown = () =>
  localStorage.setItem(COOLDOWN_KEY, String(Date.now() + COOLDOWN_MS))
export const endCooldown = () => localStorage.removeItem(COOLDOWN_KEY)

// ---- Biometrics (Face ID / Touch ID / fingerprint) via the platform authenticator.
// The credential only proves "the device owner is here"; nothing is sent anywhere.
export const biometricsAvailable = async () => {
  try {
    return Boolean(
      window.PublicKeyCredential &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    )
  } catch {
    return false
  }
}

export const enrollBiometrics = async () => {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: random(32),
      rp: { name: 'Budgee' },
      user: { id: random(16), name: 'budgee', displayName: 'Budgee' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
      },
      timeout: 60_000,
    },
  })
  writeConfig({ ...readConfig(), bio: { id: toB64(cred.rawId) } })
}
export const disableBiometrics = () =>
  writeConfig({ ...readConfig(), bio: null })

export const verifyBiometrics = async () => {
  const bio = readConfig()?.bio
  if (!bio) return false
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: random(32),
      allowCredentials: [{ type: 'public-key', id: fromB64(bio.id) }],
      userVerification: 'required',
      timeout: 60_000,
    },
  })
  return Boolean(assertion)
}

// ---- Reload vs. fresh launch
// A page reload while you are using the app must not lock it; coming back after the
// chosen delay, or opening the app fresh, must. `lastActive` is refreshed while the
// app is in use; the sessionStorage flag exists only for the current app session
// (it survives a reload, not a new launch).
const ACTIVE_KEY = 'budgee-lock-active'
const SESSION_KEY = 'budgee-lock-ok'
const RELOAD_GRACE_MS = 10_000

export const markActive = () =>
  localStorage.setItem(ACTIVE_KEY, String(Date.now()))
export const markUnlocked = () => sessionStorage.setItem(SESSION_KEY, '1')

export const shouldStartLocked = (config = readConfig(), now = Date.now()) => {
  if (!config?.pin) return false
  if (!sessionStorage.getItem(SESSION_KEY)) return true // fresh launch
  const away = now - (Number(localStorage.getItem(ACTIVE_KEY)) || 0)
  return away >= Math.max(config.timeoutMs ?? 60_000, RELOAD_GRACE_MS)
}
