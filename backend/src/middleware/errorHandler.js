const { env } = require('../config/env')
const { sendError, MESSAGES } = require('../utils/http')

const notFound = (_req, res) => {
  sendError(res, 404, "We couldn't find what you were looking for")
}

// Central error handler: every thrown or passed error leaves as { message, code },
// with nothing internal in it outside development.
const errorHandler = (err, req, res, _next) => {
  if (err.message === 'Not allowed by CORS') {
    return sendError(res, 403, 'This request was blocked for security reasons')
  }

  if (err.type === 'entity.too.large' || err.type === 'entity.parse.failed') {
    return sendError(
      res,
      err.status || 400,
      "We couldn't read that request. Please try again"
    )
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return sendError(
      res,
      400,
      err.field === 'file'
        ? 'That file is too large. Choose one under 2 MB'
        : 'That image is too large. Choose one under 2 MB'
    )
  }
  if (err.code === 'BAD_FILE') return sendError(res, 400, err.message)
  if (err.message?.startsWith('Only JPG')) {
    return sendError(res, 400, err.message)
  }
  if (err.name === 'MulterError') {
    return sendError(
      res,
      400,
      "That image couldn't be uploaded. Try another one"
    )
  }

  console.error(`[${req.id}]`, err.stack)
  res.status(500).json({
    message: MESSAGES.serverError,
    code: 'INTERNAL_ERROR',
    requestId: req.id,
    error: env.isDev ? err.message : undefined,
  })
}

module.exports = { notFound, errorHandler }
