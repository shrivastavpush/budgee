const { env } = require('../config/env')
const { sendError } = require('../utils/http')

const notFound = (_req, res) => {
  sendError(res, 404, 'Route not found')
}

// Central error handler: every thrown or passed error leaves as { message, code },
// with nothing internal in it outside development.
const errorHandler = (err, _req, res, _next) => {
  if (err.message === 'Not allowed by CORS') {
    return sendError(res, 403, 'Not allowed by CORS')
  }

  if (err.type === 'entity.too.large' || err.type === 'entity.parse.failed') {
    return sendError(res, err.status || 400, 'Invalid request body')
  }

  if (err.name === 'MulterError' || err.message?.startsWith('Only .jpeg')) {
    return sendError(res, 400, err.message)
  }

  console.error(err.stack)
  res.status(500).json({
    message: 'Internal Server Error',
    code: 'INTERNAL_ERROR',
    error: env.isDev ? err.message : undefined,
  })
}

module.exports = { notFound, errorHandler }
