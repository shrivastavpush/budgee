const crypto = require('crypto')

// Every request gets an id (echoed in the `X-Request-Id` response header and in the log
// line for a 500), so a user's "it failed" can be matched to one server log entry.
// A client-supplied id is kept only if it looks like one: it ends up in logs.
const SAFE_ID = /^[A-Za-z0-9_-]{8,64}$/

const requestId = (req, res, next) => {
  const sent = req.get('x-request-id')
  req.id = sent && SAFE_ID.test(sent) ? sent : crypto.randomUUID()
  res.set('X-Request-Id', req.id)
  next()
}

module.exports = { requestId }
