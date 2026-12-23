const express = require('express')
const { protect } = require('../../middleware/auth')
const { getDashboardData } = require('./dashboard.controller')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { dashboardQuery } = require('./dashboard.schemas')

const router = express.Router()

router.get(
  '/',
  apiLimiter,
  protect,
  validate({ query: dashboardQuery }),
  getDashboardData
)

module.exports = router
