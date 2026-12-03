const express = require('express')
const { z } = require('zod')
const { protect } = require('../../middleware/auth')
const { uploadLimiter, apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const upload = require('../../middleware/upload')
const { importTransactions, undoImport } = require('./import.controller')

const router = express.Router()

const query = z.object({
  mode: z.enum(['preview', 'commit']).default('preview'),
  // Used for rows the file doesn't say anything about.
  type: z.enum(['income', 'expense']).default('expense'),
})

// Previews are cheap and repeatable; only the commit counts against the upload limit.
const limit = (req, res, next) =>
  (req.query.mode === 'commit' ? uploadLimiter : apiLimiter)(req, res, next)

router.post(
  '/',
  limit,
  protect,
  upload.sheet.single('file'),
  validate({ query }),
  importTransactions
)

router.delete(
  '/:batchId',
  apiLimiter,
  protect,
  validate({ params: z.object({ batchId: z.uuid() }) }),
  undoImport
)

module.exports = router
