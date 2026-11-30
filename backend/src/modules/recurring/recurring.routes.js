const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { createBody, updateBody } = require('./recurring.schemas')
const {
  listRecurring,
  createRecurring,
  updateRecurring,
  deleteRecurring,
} = require('./recurring.controller')

const router = express.Router()

router.get('/', apiLimiter, protect, listRecurring)
router.post(
  '/',
  apiLimiter,
  protect,
  validate({ body: createBody }),
  createRecurring
)
router.patch(
  '/:id',
  apiLimiter,
  protect,
  validate({ body: updateBody }),
  updateRecurring
)
router.delete('/:id', apiLimiter, protect, deleteRecurring)

module.exports = router
