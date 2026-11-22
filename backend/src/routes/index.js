const express = require('express')
const authRoutes = require('../modules/auth/auth.routes')
const incomeRoutes = require('../modules/income/income.routes')
const expenseRoutes = require('../modules/expense/expense.routes')
const dashboardRoutes = require('../modules/dashboard/dashboard.routes')

// Mounted at /api/v1 by app.js
const router = express.Router()

router.use('/auth', authRoutes)
router.use('/income', incomeRoutes)
router.use('/expense', expenseRoutes)
router.use('/dashboard', dashboardRoutes)

module.exports = router
