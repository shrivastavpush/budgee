require('dotenv').config()

// Fail closed: an unset NODE_ENV must never enable dev-only behaviour
// (verbose errors, localhost CORS, insecure cookies). Local dev sets it in .env.
const nodeEnv = process.env.NODE_ENV || 'production'

// Single source of truth for configuration. Read env vars here, nowhere else.
const env = Object.freeze({
  nodeEnv,
  isProd: nodeEnv === 'production',
  isDev: nodeEnv === 'development',
  // Local-only passwordless login. Requires NODE_ENV=development AND an explicit opt-in.
  devAuthBypass:
    nodeEnv === 'development' && process.env.DEV_AUTH_BYPASS === 'true',
  port: Number(process.env.PORT) || 5000,
  // Reverse-proxy hops in front of the app (client IP for rate limiting).
  // 1 = Render only; 2 = Vercel rewrite + Render (see README, "Same-origin API").
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS) || 1,
  // true when the browser only talks to the API through the frontend's own /api proxy
  // (Vercel rewrite): cookies are then first-party, so SameSite=Strict is safe.
  sameOriginProxy: process.env.SAME_ORIGIN_PROXY === 'true',
  clientUrl: process.env.CLIENT_URL,
  mongoUri: process.env.MONGO_URI,
  mongoMaxPool: Number(process.env.MONGO_MAX_POOL) || 50,
  redisUrl: process.env.REDIS_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}:refresh`,
  // Google Sign-In uses a backend-only secret to exchange popup authorization codes.
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  imagekitPrivateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  keepAliveUrl: process.env.RENDER_EXTERNAL_URL,
  // Push reminders (all optional; the feature is off until all three VAPID values are
  // set). VAPID_SUBJECT is a contact for the push services: a mailto: or https: URL.
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY,
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY,
  vapidSubject: process.env.VAPID_SUBJECT,
  // Shared secret for POST /push/run (the external scheduler).
  pushCronSecret: process.env.PUSH_CRON_SECRET,
})

// Called once at boot (not on require) so modules stay importable in tests/scripts.
const validateEnv = () => {
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters')
  }
  if (env.isProd && !process.env.JWT_REFRESH_SECRET) {
    console.warn(
      'JWT_REFRESH_SECRET is not set; deriving it from JWT_SECRET. Set a separate value.'
    )
  }
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not set')
  }
}

module.exports = { env, validateEnv }
