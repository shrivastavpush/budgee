const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const schemas = require('./category.schemas')
const c = require('./category.controller')

const router = express.Router()
const guard = [apiLimiter, protect]

router.get(
  '/',
  ...guard,
  validate({ query: schemas.listQuery }),
  c.listCategories
)
router.post(
  '/',
  ...guard,
  validate({ body: schemas.createBody }),
  c.createCategory
)
router.patch(
  '/:id',
  ...guard,
  validate({ body: schemas.updateBody }),
  c.updateCategory
)
router.post(
  '/:id/merge',
  ...guard,
  validate({ body: schemas.mergeBody }),
  c.mergeCategory
)
router.delete('/:id', ...guard, c.deleteCategory)

module.exports = router
