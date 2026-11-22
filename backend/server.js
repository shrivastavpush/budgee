// Process entrypoint: validate env, connect, listen, handle shutdown.
const mongoose = require('mongoose')
const { env, validateEnv } = require('./src/config/env')
const connectDB = require('./src/config/db')
const { closeRedis } = require('./src/config/redis')
const startKeepAlive = require('./src/jobs/keepAlive')
const createApp = require('./src/app')

validateEnv()

// Fail fast and let the process manager restart on unexpected errors.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason)
})
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err)
  process.exit(1)
})

const start = async () => {
  try {
    await connectDB()
    startKeepAlive()

    const server = createApp().listen(env.port, () => {
      console.log(`App listening on port ${env.port}`)
    })
    server.keepAliveTimeout = 65 * 1000 // above typical LB idle timeout (60s)
    server.headersTimeout = 66 * 1000
    server.requestTimeout = 30 * 1000 // drop slow/stalled requests

    const shutdown = (signal) => {
      console.log(`${signal} received, shutting down`)
      server.close(async () => {
        await mongoose.connection.close()
        await closeRedis().catch(() => {})
        process.exit(0)
      })
      setTimeout(() => process.exit(1), 10000).unref()
    }
    process.on('SIGTERM', () => shutdown('SIGTERM'))
    process.on('SIGINT', () => shutdown('SIGINT'))
  } catch (error) {
    console.error('Failed to start server', error)
    process.exit(1)
  }
}

start()
