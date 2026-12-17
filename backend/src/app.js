const path = require('path')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const compression = require('compression')
const morgan = require('morgan')
const hpp = require('hpp')
const mongoose = require('mongoose')
const { env } = require('./config/env')
const { allowedOrigins } = require('./config/origins')
const sanitizeRequest = require('./middleware/sanitize')
const { requestId } = require('./middleware/requestId')
const { notFound, errorHandler } = require('./middleware/errorHandler')
const apiRoutes = require('./routes')

// Builds the Express app without starting a server (testable, no side effects).
const createApp = () => {
  const app = express()
  app.set('trust proxy', env.trustProxyHops)
  app.disable('x-powered-by')

  // Helmet sets secure defaults; CSP is locked down for a JSON API (no scripts /
  // styles / frames). Prefer nonces/hashes if any HTML UI is ever served here.
  app.use(requestId)
  app.use(helmet())
  app.use(
    helmet.contentSecurityPolicy({
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        scriptSrc: ["'none'"],
        styleSrc: ["'none'"],
        imgSrc: ["'none'"],
        connectSrc: ["'none'"],
        fontSrc: ["'none'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'none'"],
        frameSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    })
  )
  app.use(compression())
  app.use(hpp())
  if (env.isDev) app.use(morgan('dev'))

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true)
        } else {
          // JSON.stringify keeps a crafted Origin header from forging log lines.
          console.error(
            `Blocked by CORS from origin: ${JSON.stringify(origin)}`
          )
          callback(new Error('Not allowed by CORS'))
        }
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      credentials: true,
    })
  )

  app.use(express.json({ limit: '10kb' }))
  app.use(sanitizeRequest)

  app.use('/api/v1', apiRoutes)

  // Legacy avatar files uploaded before ImageKit.
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))

  app.get('/', (_req, res) => {
    res.send('This is budgee backend - with realtime data update')
  })

  app.get('/health', (_req, res) => {
    const ok = mongoose.connection.readyState === 1
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'unavailable' })
  })

  app.use(notFound)
  app.use(errorHandler)

  return app
}

module.exports = createApp
