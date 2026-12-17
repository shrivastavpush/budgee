const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { overviewQuery } = require('./transaction.schemas')
const {
  getAll,
  overview,
  bulk,
  bulkBody,
  allListQuery,
} = require('./all.controller')

// Income and expenses together: GET /transaction/get?type=all|income|expense.
const router = express.Router()
const guard = [apiLimiter, protect]

router.get('/get', ...guard, validate({ query: allListQuery }), getAll)
router.post('/bulk', ...guard, validate({ body: bulkBody }), bulk)
router.get('/overview', ...guard, validate({ query: overviewQuery }), overview)

module.exports = router
