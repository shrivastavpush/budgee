const express = require('express')
const authRoutes = require('../modules/auth/auth.routes')
const incomeRoutes = require('../modules/income/income.routes')
const expenseRoutes = require('../modules/expense/expense.routes')
const allowanceRoutes = require('../modules/allowance/allowance.routes')
const dashboardRoutes = require('../modules/dashboard/dashboard.routes')
const allTransactionRoutes = require('../modules/transactions/all.routes')
const budgetRoutes = require('../modules/budget/budget.routes')
const recurringRoutes = require('../modules/recurring/recurring.routes')
const categoryRoutes = require('../modules/category/category.routes')
const importRoutes = require('../modules/import/import.routes')
const groupRoutes = require('../modules/group/group.routes')
const goalRoutes = require('../modules/goal/goal.routes')
const accountRoutes = require('../modules/account/account.routes')
const pushRoutes = require('../modules/push/push.routes')

// Mounted at /api/v1 by app.js
const router = express.Router()

// Responses hold personal financial data: never let a browser, proxy or CDN store them.
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

router.use('/auth', authRoutes)
router.use('/income', incomeRoutes)
router.use('/expense', expenseRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/transaction', allTransactionRoutes)
router.use('/budget', budgetRoutes)
router.use('/allowance', allowanceRoutes)
router.use('/recurring', recurringRoutes)
router.use('/category', categoryRoutes)
router.use('/import', importRoutes)
router.use('/group', groupRoutes)
router.use('/goal', goalRoutes)
router.use('/account', accountRoutes)
router.use('/push', pushRoutes)

module.exports = router
