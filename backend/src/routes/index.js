const express = require('express')
const authRoutes = require('../modules/auth/auth.routes')
const incomeRoutes = require('../modules/income/income.routes')
const expenseRoutes = require('../modules/expense/expense.routes')
const dashboardRoutes = require('../modules/dashboard/dashboard.routes')
const budgetRoutes = require('../modules/budget/budget.routes')
const recurringRoutes = require('../modules/recurring/recurring.routes')
const categoryRoutes = require('../modules/category/category.routes')

// Mounted at /api/v1 by app.js
const router = express.Router()

router.use('/auth', authRoutes)
router.use('/income', incomeRoutes)
router.use('/expense', expenseRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/budget', budgetRoutes)
router.use('/recurring', recurringRoutes)
router.use('/category', categoryRoutes)

module.exports = router
