const express = require('express')
const { protect, requireTrustedOrigin } = require('../../middleware/auth')
const { allowedOrigins } = require('../../config/origins')
const { sendError } = require('../../utils/http')
const upload = require('../../middleware/upload')

const {
  authLimiter,
  registerLimiter,
  loginAccountLimiter,
  passwordChangeLimiter,
  apiLimiter,
  uploadLimiter,
} = require('../../middleware/rateLimiter')
const {
  registerUser,
  loginUser,
  googleLogin,
  closeAccount,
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

const requireGooglePopupRequest = (req, res, next) => {
  const origin = req.get('origin')
  if (
    req.get('x-requested-with') !== 'XmlHttpRequest' ||
    !origin ||
    !allowedOrigins.includes(origin)
  ) {
    return sendError(
      res,
      403,
      "We couldn't verify that Google sign-in. Please try again"
    )
  }
  next()
}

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
  requireGooglePopupRequest,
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
// Strict limiters: it checks a password, like login does (per IP and per account).
router.post(
  '/change-password',
  authLimiter,
  protect,
  passwordChangeLimiter,
  validate({ body: schemas.changePassword }),
  changePassword
)

// Strict limiter: it checks a password, like login does.
router.post(
  '/close-account',
  authLimiter,
  protect,
  validate({ body: schemas.closeAccount }),
  (req, res, next) =>
    req.valid.body.code ? requireGooglePopupRequest(req, res, next) : next(),
  closeAccount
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
