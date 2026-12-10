const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const schemas = require('./group.schemas')
const c = require('./group.controller')

const router = express.Router()
const guard = [apiLimiter, protect]

router.get('/', ...guard, validate({ query: schemas.listQuery }), c.list)
router.post('/', ...guard, validate({ body: schemas.createBody }), c.create)
router.get('/:id', ...guard, c.get)
router.patch('/:id', ...guard, validate({ body: schemas.updateBody }), c.update)
router.delete('/:id', ...guard, c.remove)

module.exports = router
