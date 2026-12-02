// One place that turns any failed request into text a person can act on.
// Pure (no UI imports) so it is unit-tested.

const TIMEOUT_CODES = new Set(['ECONNABORTED', 'ETIMEDOUT'])

const serverMessage = (error) => {
  const message = error?.response?.data?.message
  return typeof message === 'string' && message.trim() ? message : null
}

/**
 * @param error    an axios error (or anything thrown)
 * @param fallback what to say for a 4xx that carries no server message
 */
export const errorMessage = (
  error,
  fallback = 'Something went wrong. Please try again'
) => {
  if (typeof error === 'string') return error

  const status = error?.response?.status
  if (!status) {
    if (TIMEOUT_CODES.has(error?.code)) {
      return 'The request timed out. Please try again'
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return "You're offline. Check your connection"
    }
    // A bug in our own code is not a connection problem.
    if (error?.request) {
      return "Can't reach the server. Check your connection"
    }
    return fallback
  }
  if (status === 429) {
    return serverMessage(error) ?? 'Too many requests. Please try again later'
  }
  if (status >= 500) return 'Something went wrong on our side. Please try again'
  return serverMessage(error) ?? fallback
}

// True when the request never got an answer (offline, timeout, unreachable).
export const isNetworkError = (error) => !error?.response
