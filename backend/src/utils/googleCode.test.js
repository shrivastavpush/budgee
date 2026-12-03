process.env.GOOGLE_CLIENT_ID = 'client-id.apps.googleusercontent.com'
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { exchangeGoogleCode } = require('./googleToken')

test('exchanges a popup code using the exact frontend origin and returns only its ID token', async () => {
  const originalFetch = global.fetch
  let request
  global.fetch = async (url, options) => {
    request = { url, options }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        id_token: 'verified-later',
        access_token: 'discarded',
        refresh_token: 'discarded',
      }),
    }
  }

  try {
    const idToken = await exchangeGoogleCode(
      'one-time-code',
      'https://budgeee.vercel.app'
    )
    const params = new URLSearchParams(request.options.body)
    assert.equal(request.url, 'https://oauth2.googleapis.com/token')
    assert.equal(request.options.method, 'POST')
    assert.equal(params.get('code'), 'one-time-code')
    assert.equal(params.get('client_id'), process.env.GOOGLE_CLIENT_ID)
    assert.equal(params.get('client_secret'), process.env.GOOGLE_CLIENT_SECRET)
    assert.equal(params.get('redirect_uri'), 'https://budgeee.vercel.app')
    assert.equal(params.get('grant_type'), 'authorization_code')
    assert.equal(idToken, 'verified-later')
  } finally {
    global.fetch = originalFetch
  }
})

test('treats a rejected authorization code as an invalid sign-in', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => ({ ok: false, status: 400 })
  try {
    assert.equal(
      await exchangeGoogleCode('expired-code', 'https://budgeee.vercel.app'),
      null
    )
  } finally {
    global.fetch = originalFetch
  }
})
