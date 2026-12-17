const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { createBody, updateBody } = require('./account.schemas')
const {
  listAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
} = require('./account.controller')

const router = express.Router()

router.get('/', apiLimiter, protect, listAccounts)
router.post(
  '/',
  apiLimiter,
  protect,
  validate({ body: createBody }),
  createAccount
)
router.patch(
  '/:id',
  apiLimiter,
  protect,
  validate({ body: updateBody }),
  updateAccount
)
router.delete('/:id', apiLimiter, protect, deleteAccount)

module.exports = router
