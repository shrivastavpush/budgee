const { env } = require('../config/env')

const notFound = (_req, res) => {
  res.status(404).json({ message: 'Route not found' })
}

// Central error handler: maps known errors to client-safe responses.
const errorHandler = (err, _req, res, _next) => {
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'Not allowed by CORS' })
  }

  if (err.type === 'entity.too.large' || err.type === 'entity.parse.failed') {
    return res
      .status(err.status || 400)
      .json({ message: 'Invalid request body' })
  }

  if (err.name === 'MulterError' || err.message?.startsWith('Only .jpeg')) {
    return res.status(400).json({ message: err.message })
  }

  console.error(err.stack)
  res.status(500).json({
    message: 'Internal Server Error',
    error: env.isDev ? err.message : undefined,
  })
}

module.exports = { notFound, errorHandler }
