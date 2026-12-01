const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const {
  transactionBody,
  listQuery,
  exportQuery,
  overviewQuery,
} = require('./transaction.schemas')

/**
 * Income and expense expose identical endpoints; they differ only in the label
 * field ('source' | 'category') and the controller handlers they get.
 */
module.exports = ({ field, label, handlers }) => {
  const body = transactionBody({ field, label })
  const guard = [apiLimiter, protect]
  const router = express.Router()

  router.post('/add', ...guard, validate({ body }), handlers.add)
  router.get('/get', ...guard, validate({ query: listQuery }), handlers.getAll)
  router.get(
    '/overview',
    ...guard,
    validate({ query: overviewQuery }),
    handlers.overview
  )
  router.get(
    '/downloadexcel',
    ...guard,
    validate({ query: exportQuery }),
    handlers.downloadExcel
  )
  router.delete('/:id', ...guard, handlers.remove)
  router.patch('/:id', ...guard, validate({ body }), handlers.update)

  return router
}
