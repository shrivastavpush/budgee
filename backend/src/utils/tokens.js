const jwt = require('jsonwebtoken')
const { env } = require('../config/env')

const ACCESS_TTL = '15m'
// Sliding: every refresh (about every 15 min while the app is used) re-issues the cookie,
// so this is how long someone can stay away before signing in again.
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000
const COOKIE_NAME = 'refreshToken'
const COOKIE_PATH = '/api/v1/auth'

const refreshSecret = () => env.jwtRefreshSecret

const signAccessToken = (id) =>
  jwt.sign({ id, typ: 'access' }, env.jwtSecret, {
    expiresIn: ACCESS_TTL,
    algorithm: 'HS256',
  })

const signRefreshToken = (id, v = 0) =>
  jwt.sign({ id, v, typ: 'refresh' }, refreshSecret(), {
    expiresIn: Math.floor(REFRESH_TTL_MS / 1000),
    algorithm: 'HS256',
  })

const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, refreshSecret(), { algorithms: ['HS256'] })
  return decoded?.typ === 'refresh' && decoded.id ? decoded : null
}

// Frontend (Vercel) and API (Render) are different sites in production, so by default
// the cookie must be SameSite=None; Secure. When every call goes through the frontend's
// same-origin /api proxy (SAME_ORIGIN_PROXY=true) the cookie is first-party and Strict
// closes the cross-site request door completely.
const cookieOptions = () => {
  const prod = env.isProd
  return {
    httpOnly: true,
    secure: prod,
    sameSite: env.sameOriginProxy ? 'strict' : prod ? 'none' : 'lax',
    path: COOKIE_PATH,
  }
}

const setRefreshCookie = (res, userId, version = 0) =>
  res.cookie(COOKIE_NAME, signRefreshToken(userId, version), {
    ...cookieOptions(),
    maxAge: REFRESH_TTL_MS,
  })

const clearRefreshCookie = (res) =>
  res.clearCookie(COOKIE_NAME, cookieOptions())

// Minimal cookie parsing; avoids adding cookie-parser for a single cookie.
const readRefreshCookie = (req) => {
  const header = req.headers.cookie
  if (!header) return null
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    if (part.slice(0, idx).trim() === COOKIE_NAME) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim())
      } catch {
        return null
      }
    }
  }
  return null
}

module.exports = {
  cookieOptions,
  signAccessToken,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  readRefreshCookie,
}
