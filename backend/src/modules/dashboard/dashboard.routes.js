const express = require('express')
const { protect } = require('../../middleware/auth')
const { getDashboardData, getMonthDetail } = require('./dashboard.controller')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { dashboardQuery, monthQuery } = require('./dashboard.schemas')

const router = express.Router()

router.get(
  '/',
  apiLimiter,
  protect,
  validate({ query: dashboardQuery }),
  getDashboardData
)

router.get(
  '/month',
  apiLimiter,
  protect,
  validate({ query: monthQuery }),
  getMonthDetail
)

module.exports = router
