const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const { createBody, updateBody, moveBody } = require('./goal.schemas')
const {
  listGoals,
  createGoal,
  updateGoal,
  moveMoney,
  deleteGoal,
} = require('./goal.controller')

const router = express.Router()

router.get('/', apiLimiter, protect, listGoals)
router.post(
  '/',
  apiLimiter,
  protect,
  validate({ body: createBody }),
  createGoal
)
router.patch(
  '/:id',
  apiLimiter,
  protect,
  validate({ body: updateBody }),
  updateGoal
)
router.post(
  '/:id/move',
  apiLimiter,
  protect,
  validate({ body: moveBody }),
  moveMoney
)
router.delete('/:id', apiLimiter, protect, deleteGoal)

module.exports = router
