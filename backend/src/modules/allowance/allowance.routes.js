const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { getQuery, putBody } = require('./allowance.schemas')
const {
  getAllowance,
  putAllowance,
  deleteAllowance,
} = require('./allowance.controller')

const router = express.Router()

router.get(
  '/',
  apiLimiter,
  protect,
  validate({ query: getQuery }),
  getAllowance
)
router.put(
  '/',
  apiLimiter,
  protect,
  validate({ query: getQuery, body: putBody }),
  putAllowance
)
router.delete('/', apiLimiter, protect, deleteAllowance)

module.exports = router
