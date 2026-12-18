const express = require('express')
const { protect } = require('../../middleware/auth')
const { apiLimiter } = require('../../middleware/rateLimiter')
const validate = require('../../middleware/validate')
const {
  subscribeBody,
  updateBody,
  endpointBody,
  endpointQuery,
} = require('./push.schemas')
const c = require('./push.controller')

const router = express.Router()

router.get('/config', apiLimiter, protect, c.config)
router.get(
  '/',
  apiLimiter,
  protect,
  validate({ query: endpointQuery }),
  c.status
)
router.post(
  '/subscribe',
  apiLimiter,
  protect,
  validate({ body: subscribeBody }),
  c.subscribe
)
router.patch('/', apiLimiter, protect, validate({ body: updateBody }), c.update)
router.post(
  '/unsubscribe',
  apiLimiter,
  protect,
  validate({ body: endpointBody }),
  c.unsubscribe
)
// Called by the scheduler (a GitHub Actions cron), not by a signed-in user.
router.post('/run', apiLimiter, c.run)

module.exports = router
