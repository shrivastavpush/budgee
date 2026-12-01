const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { upsertBody, listQuery } = require('./budget.schemas')
const {
  listBudgets,
  upsertBudget,
  deleteBudget,
} = require('./budget.controller')

const router = express.Router()

router.get(
  '/',
  apiLimiter,
  protect,
  validate({ query: listQuery }),
  listBudgets
)
router.put(
  '/',
  apiLimiter,
  protect,
  validate({ query: listQuery, body: upsertBody }),
  upsertBudget
)
router.delete('/:id', apiLimiter, protect, deleteBudget)

module.exports = router
