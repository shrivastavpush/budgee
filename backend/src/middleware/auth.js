const jwt = require('jsonwebtoken')
const { allowedOrigins } = require('../config/origins')
const { toObjectId } = require('../utils/objectId')
const { env } = require('../config/env')

// Stateless JWT verification: no DB hit per request. Access tokens last 15m;
// revocation/deleted users are enforced at refresh time (/auth/refresh).
exports.protect = (req, res, next) => {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' })
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
    })
    const id = decoded?.id
    // Reject operator objects in JWT claims (NoSQL injection via userId).
    if (
      typeof id !== 'string' ||
      !toObjectId(id) ||
      decoded.typ === 'refresh'
    ) {
      return res.status(401).json({ message: 'Not authorized, token failed' })
    }
    req.user = { id, _id: id }
    next()
  } catch {
    return res.status(401).json({ message: 'Not authorized, token failed' })
  }
}

// CSRF defence for cookie-authenticated endpoints: browsers always send Origin
// on cross-site POSTs, so reject any that isn't on the allowlist.
exports.requireTrustedOrigin = (req, res, next) => {
  const origin = req.headers.origin
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ message: 'Untrusted origin' })
  }
  next()
}
