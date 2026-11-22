const express = require('express')
const { protect, requireTrustedOrigin } = require('../../middleware/auth')
const upload = require('../../middleware/upload')

const {
  authLimiter,
  apiLimiter,
  uploadLimiter,
} = require('../../middleware/rateLimiter')
const {
  registerUser,
  loginUser,
  getUserInfo,
  refreshToken,
  logoutUser,
} = require('./auth.controller')

const { uploadImage } = require('./upload.controller')

const router = express.Router()

// Auth routes with strict rate limiting and DB operation limiting
router.post('/register', authLimiter, registerUser)
router.post('/login', authLimiter, loginUser)

router.post('/refresh', apiLimiter, requireTrustedOrigin, refreshToken)
router.post('/logout', apiLimiter, requireTrustedOrigin, logoutUser)

router.get('/getUser', apiLimiter, protect, getUserInfo)

// Upload route with upload-specific rate limiting
router.post(
  '/upload-image',
  protect,
  uploadLimiter,
  upload.single('image'),
  uploadImage
)

module.exports = router
