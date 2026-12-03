const express = require('express')
const { protect, requireTrustedOrigin } = require('../../middleware/auth')
const upload = require('../../middleware/upload')

const {
  authLimiter,
  registerLimiter,
  loginAccountLimiter,
  apiLimiter,
  uploadLimiter,
} = require('../../middleware/rateLimiter')
const {
  registerUser,
  loginUser,
  googleLogin,
  getUserInfo,
  refreshToken,
  logoutUser,
  updateProfile,
  changePassword,
} = require('./auth.controller')

const { uploadImage } = require('./upload.controller')
const { env } = require('../../config/env')
const validate = require('../../middleware/validate')
const schemas = require('./auth.schemas')

const router = express.Router()

// Auth routes with strict rate limiting and DB operation limiting
router.post(
  '/register',
  authLimiter,
  registerLimiter,
  validate({ body: schemas.register }),
  registerUser
)
router.post(
  '/google',
  authLimiter,
  validate({ body: schemas.google }),
  googleLogin
)
router.post(
  '/login',
  authLimiter,
  validate({ body: schemas.login }),
  loginAccountLimiter,
  loginUser
)

// Local development only: never registered unless NODE_ENV=development and DEV_AUTH_BYPASS=true.
if (env.devAuthBypass) {
  const { devLogin } = require('./dev.controller')
  router.post('/dev-login', authLimiter, devLogin)
}

router.post('/refresh', apiLimiter, requireTrustedOrigin, refreshToken)
router.post('/logout', apiLimiter, requireTrustedOrigin, logoutUser)

router.get('/getUser', apiLimiter, protect, getUserInfo)
router.patch(
  '/profile',
  apiLimiter,
  protect,
  validate({ body: schemas.updateProfile }),
  updateProfile
)
// Strict limiter: it checks a password, like login does.
router.post(
  '/change-password',
  authLimiter,
  protect,
  validate({ body: schemas.changePassword }),
  changePassword
)

// Upload route with upload-specific rate limiting
router.post(
  '/upload-image',
  uploadLimiter,
  protect,
  upload.single('image'),
  uploadImage
)

module.exports = router
