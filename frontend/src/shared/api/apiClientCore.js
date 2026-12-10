// A small fetch-based HTTP client with the slice of the axios API the app used
// (get/post/put/patch/delete, params, headers, responseType, timeout, and errors
// shaped like { response: { status, data }, code, request }). It exists so the app
// ships no HTTP library. Kept free of env and app imports so it is unit-tested.

const buildUrl = (baseURL, url, params) => {
  const query = new URLSearchParams()
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) query.append(key, String(value))
  })
  const qs = query.toString()
  return `${baseURL}${url}${qs ? (url.includes('?') ? '&' : '?') + qs : ''}`
}

const parseBody = async (res, responseType) => {
  if (responseType === 'blob') return res.blob()
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const failure = (message, props) => Object.assign(new Error(message), props)

/**
 * @param options.baseURL       prefix for every url ('' = same origin)
 * @param options.timeout       ms before a request is aborted (code 'ECONNABORTED')
 * @param options.getToken      current access token or null (sent as Bearer)
 * @param options.refresh       async () => new access token (called once on a 401)
 * @param options.isAuthUrl     (url) => true for login/register/refresh/logout: never refreshed
 * @param options.onUnauthorized called when a 401 could not be recovered
 * @param options.retryDelays   ms to wait before each retry of a GET that failed for a
 *                              transient reason (offline blip, timeout, 502/503/504 while
 *                              the server wakes up). [] disables retries.
 * @param options.fetchImpl     injectable for tests
 */
export const createApiClient = ({
  baseURL = '',
  timeout = 10000,
  getToken = () => null,
  refresh,
  isAuthUrl = () => false,
  onUnauthorized,
  retryDelays = [600, 1800],
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  fetchImpl = (...args) => globalThis.fetch(...args),
} = {}) => {
  // One attempt, no auth handling. `raw` exposes this for the refresh call itself.
  const send = async (method, url, config = {}) => {
    const { params, data, headers = {}, responseType, signal } = config
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData
    const init = {
      method: method.toUpperCase(),
      credentials: 'include', // send the httpOnly refresh cookie
      headers: {
        Accept: 'application/json',
        // Left unset for FormData so the browser adds the multipart boundary.
        ...(data !== undefined &&
          !isForm && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(data !== undefined && { body: isForm ? data : JSON.stringify(data) }),
    }
    const controller = new AbortController()
    signal?.addEventListener('abort', () => controller.abort())
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, config.timeout ?? timeout)

    const request = { url, method: init.method }
    let res
    try {
      res = await fetchImpl(buildUrl(baseURL, url, params), {
        ...init,
        signal: controller.signal,
      })
    } catch (e) {
      if (timedOut) {
        throw failure('timeout', {
          code: 'ECONNABORTED',
          request,
          config: { url },
        })
      }
      throw failure(e?.message ?? 'Network Error', {
        code: 'ERR_NETWORK',
        request,
        config: { url },
      })
    } finally {
      clearTimeout(timer)
    }

    const body = await parseBody(res, responseType)
    const response = { status: res.status, data: body, headers: res.headers }
    if (!res.ok) {
      throw failure(`Request failed with status code ${res.status}`, {
        response,
        request,
        config: { url },
      })
    }
    return response
  }

  const TRANSIENT_STATUS = [502, 503, 504]
  const isTransient = (e) =>
    e.code === 'ERR_NETWORK' ||
    e.code === 'ECONNABORTED' ||
    TRANSIENT_STATUS.includes(e.response?.status)

  // Reads are safe to repeat, so a hiccup (or a free-tier server waking up) costs a
  // short wait instead of an error screen. Writes are never retried: they are not
  // idempotent here, and the offline outbox already handles them.
  const attempt = async (method, url, config) => {
    for (let i = 0; ; i++) {
      try {
        return await send(method, url, config)
      } catch (e) {
        const offline = globalThis.navigator?.onLine === false
        if (
          method !== 'get' ||
          !isTransient(e) ||
          offline ||
          config.signal?.aborted ||
          i >= retryDelays.length
        )
          throw e
        await sleep(retryDelays[i])
      }
    }
  }

  const request = async (method, url, config = {}) => {
    const withAuth = (c) => {
      const token = getToken()
      return token
        ? { ...c, headers: { ...c.headers, Authorization: `Bearer ${token}` } }
        : c
    }
    try {
      return await attempt(method, url, withAuth(config))
    } catch (error) {
      if (error.response?.status !== 401) throw error
      // Access token expired: refresh once, then retry the original request.
      if (refresh && !isAuthUrl(url)) {
        try {
          const token = await refresh()
          return await attempt(method, url, {
            ...config,
            headers: { ...config.headers, Authorization: `Bearer ${token}` },
          })
        } catch (retryError) {
          // A retry that fails for another reason is that reason, not "signed out".
          if (retryError.response?.status !== 401) {
            throw retryError
          }
        }
      }
      onUnauthorized?.(url)
      throw error
    }
  }

  return {
    get: (url, config) => request('get', url, config),
    delete: (url, config) => request('delete', url, config),
    post: (url, data, config) => request('post', url, { ...config, data }),
    put: (url, data, config) => request('put', url, { ...config, data }),
    patch: (url, data, config) => request('patch', url, { ...config, data }),
    raw: (method, url, config) => send(method, url, config),
  }
}
