const express = require('express')
const { protect } = require('../../middleware/auth')
const { getDashboardData } = require('./dashboard.controller')
const { apiLimiter } = require('../../middleware/rateLimiter')

const router = express.Router()

router.get('/', apiLimiter, protect, getDashboardData)

module.exports = router
