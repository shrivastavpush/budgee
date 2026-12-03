// The one place API responses are shaped, so every endpoint answers the same way.
//
//   Success   data endpoints return the resource or a named collection
//             ({ data, pagination }, { items }, the created row ...);
//             actions with nothing to return use sendMessage -> { message }.
//   Error     always { message, code } (+ `errors` for field problems), built here.
//
// Status codes: 200 ok, 201 created, 400 bad input, 401 not signed in, 403 not
// allowed, 404 not found, 409 conflict, 429 rate limited, 500 our fault.

const CODES = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'RATE_LIMITED',
  503: 'SERVICE_UNAVAILABLE',
}

const codeFor = (status) => CODES[status] ?? 'INTERNAL_ERROR'

// Body of every error response.
const errorBody = (status, message, extra = {}) => ({
  message,
  code: extra.code ?? codeFor(status),
  ...(extra.errors && { errors: extra.errors }),
})

const sendError = (res, status, message, extra) =>
  res.status(status).json(errorBody(status, message, extra))

const sendMessage = (res, message, status = 200) =>
  res.status(status).json({ message })

// Wording for messages that several places send, so they never drift apart.
const MESSAGES = {
  signIn: 'Please sign in to continue',
  sessionExpired: 'Your session has expired. Please sign in again',
  serverError: 'Something went wrong on our side. Please try again',
}

module.exports = { codeFor, errorBody, sendError, sendMessage, MESSAGES }
