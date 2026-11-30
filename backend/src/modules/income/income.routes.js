const express = require('express')
const {
  addIncome,
  getAllIncome,
  deleteIncome,
  updateIncome,
  downloadIncomeExcel,
  getIncomeOverview,
} = require('./income.controller')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const {
  transactionBody,
  listQuery,
  exportQuery,
  overviewQuery,
} = require('../transactions/transaction.schemas')

const body = transactionBody({ field: 'source', label: 'Source' })

const router = express.Router()

router.post('/add', apiLimiter, protect, validate({ body }), addIncome)
router.get(
  '/get',
  apiLimiter,
  protect,
  validate({ query: listQuery }),
  getAllIncome
)
router.get(
  '/overview',
  apiLimiter,
  protect,
  validate({ query: overviewQuery }),
  getIncomeOverview
)
router.get(
  '/downloadexcel',
  apiLimiter,
  protect,
  validate({ query: exportQuery }),
  downloadIncomeExcel
)
router.delete('/:id', apiLimiter, protect, deleteIncome)
router.patch('/:id', apiLimiter, protect, validate({ body }), updateIncome)

module.exports = router
