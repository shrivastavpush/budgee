const express = require('express')
const {
  addExpense,
  getAllExpense,
  deleteExpense,
  updateExpense,
  downloadExpenseExcel,
  getExpenseOverview,
} = require('./expense.controller')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const {
  transactionBody,
  listQuery,
  exportQuery,
  overviewQuery,
} = require('../transactions/transaction.schemas')

const body = transactionBody({ field: 'category', label: 'Category' })

const router = express.Router()

router.post('/add', apiLimiter, protect, validate({ body }), addExpense)
router.get(
  '/get',
  apiLimiter,
  protect,
  validate({ query: listQuery }),
  getAllExpense
)
router.get(
  '/overview',
  apiLimiter,
  protect,
  validate({ query: overviewQuery }),
  getExpenseOverview
)
router.get(
  '/downloadexcel',
  apiLimiter,
  protect,
  validate({ query: exportQuery }),
  downloadExpenseExcel
)
router.delete('/:id', apiLimiter, protect, deleteExpense)
router.patch('/:id', apiLimiter, protect, validate({ body }), updateExpense)

module.exports = router
