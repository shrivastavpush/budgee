const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const { env } = require('../config/env')

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com']
const CERTS_TTL_MS = 60 * 60 * 1000

let cache = { keys: new Map(), fetchedAt: 0 }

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

// Verifies a Google Sign-In ID token (signature, issuer, audience, expiry) and returns
// { sub, email, name, picture } for a verified email. Returns null for anything else.
const verifyGoogleToken = async (credential) => {
  if (!env.googleClientId) return null
  const header = jwt.decode(credential, { complete: true })?.header
  if (header?.alg !== 'RS256' || !header.kid) return null
  const key = await keyFor(header.kid)
  if (!key) return null
  let claims
  try {
    claims = jwt.verify(credential, key, {
      algorithms: ['RS256'],
      audience: env.googleClientId,
      issuer: ISSUERS,
    })
  } catch {
    return null
  }
  if (!claims.sub || !claims.email || claims.email_verified !== true)
    return null
  return {
    sub: claims.sub,
    email: String(claims.email).toLowerCase(),
    name: claims.name || String(claims.email).split('@')[0],
    picture: claims.picture,
  }
}

module.exports = { verifyGoogleToken }
