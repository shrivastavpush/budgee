const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const { env } = require('../config/env')

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com']
const CERTS_TTL_MS = 60 * 60 * 1000

let cache = { keys: new Map(), fetchedAt: 0 }

const reject = (reason) => {
  console.warn(`[google-auth] rejected: ${reason}`)
  return null
}

const verificationFailureReason = (error) => {
  if (error.name === 'TokenExpiredError') return 'expired'
  if (error.name === 'NotBeforeError') return 'not_yet_valid'
  if (error.message?.startsWith('jwt audience invalid'))
    return 'audience_mismatch'
  if (error.message?.startsWith('jwt issuer invalid')) return 'issuer_mismatch'
  if (error.message === 'invalid signature') return 'invalid_signature'
  return 'invalid_claims'
}

const loadKeys = async () => {
  const res = await fetch(CERTS_URL, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error('Could not load Google signing keys')
  const { keys } = await res.json()
  cache = {
    keys: new Map(
      keys.map((k) => [
        k.kid,
        crypto.createPublicKey({ key: k, format: 'jwk' }),
      ])
    ),
    fetchedAt: Date.now(),
  }
}

const keyFor = async (kid) => {
  if (Date.now() - cache.fetchedAt > CERTS_TTL_MS || !cache.keys.has(kid)) {
    // A rotated key can show up before the TTL ends: refetch, but not on every bad token.
    if (Date.now() - cache.fetchedAt > 60 * 1000) await loadKeys()
  }
  return cache.keys.get(kid)
}

// Exchange a one-time popup code without retaining Google's access/refresh tokens.
const exchangeGoogleCode = async (code, redirectUri) => {
  if (!env.googleClientId || !env.googleClientSecret) {
    throw new Error('Google OAuth code exchange is not configured')
  }

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (response.status === 400) return null
  if (!response.ok) {
    throw new Error(`Google token exchange failed with HTTP ${response.status}`)
  }

  const tokens = await response.json()
  return typeof tokens.id_token === 'string' ? tokens.id_token : null
}

// Verifies a Google Sign-In ID token (signature, issuer, audience, expiry) and returns
// { sub, email, name, picture } for a verified email. Returns null for anything else.
const verifyGoogleToken = async (credential) => {
  if (!env.googleClientId) return reject('client_id_not_configured')
  const header = jwt.decode(credential, { complete: true })?.header
  if (header?.alg !== 'RS256' || !header.kid)
    return reject('invalid_token_header')
  const key = await keyFor(header.kid)
  if (!key) return reject('signing_key_not_found')
  let claims
  try {
    claims = jwt.verify(credential, key, {
      algorithms: ['RS256'],
      audience: env.googleClientId,
      issuer: ISSUERS,
    })
  } catch (error) {
    return reject(verificationFailureReason(error))
  }
  if (!claims.sub || !claims.email || claims.email_verified !== true)
    return reject('unverified_or_incomplete_claims')
  return {
    sub: claims.sub,
    email: String(claims.email).toLowerCase(),
    name: claims.name || String(claims.email).split('@')[0],
    picture: claims.picture,
  }
}

module.exports = { exchangeGoogleCode, verifyGoogleToken }
