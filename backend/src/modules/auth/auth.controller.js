const mongoose = require('mongoose')
const User = require('./user.model')
const bcrypt = require('bcryptjs')
const { toPublicUser } = require('../../utils/userResponse')
const {
  signAccessToken,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  readRefreshCookie,
} = require('../../utils/tokens')

// Used to equalise timing when the email doesn't exist (prevents user enumeration).
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', User.BCRYPT_ROUNDS)

// Short-lived access token in the body, long-lived refresh token in an httpOnly cookie.
const issueSession = (res, user, status) => {
  setRefreshCookie(res, user._id, user.tokenVersion ?? 0)
  res.status(status).json({
    id: user._id,
    user: toPublicUser(user),
    token: signAccessToken(user._id),
  })
}

// Accept only a plain 24-hex string (never an object like { $ne: null }) from JWT claims.
const toObjectId = (value) =>
  typeof value === 'string' && mongoose.isValidObjectId(value)
    ? new mongoose.Types.ObjectId(value)
    : null

exports.registerUser = async (req, res) => {
  // Validated and normalised by auth.schemas (trimmed name, lowercased email).
  const { fullName, email, password } = req.valid.body

  try {
    // $eq forces a literal match so a value can never be interpreted as an operator.
    const existingUser = await User.findOne({
      email: { $eq: email },
    })
    if (existingUser) {
      // Same work as a real sign-up, so response time does not reveal the email exists.
      await bcrypt.hash(password, User.BCRYPT_ROUNDS)
      return res.status(400).json({ message: 'Email already in use' })
    }

    const user = await User.create({
      fullName,
      email,
      password,
    })

    issueSession(res, user, 201)
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ message: 'Email already in use' })
    }
    console.error('Register Error:', error)
    res.status(500).json({ message: 'Error registering user' })
  }
}

exports.loginUser = async (req, res) => {
  const { email, password } = req.valid.body

  try {
    let user = await User.findOne({ email: { $eq: email } })
    if (!user) {
      // Older accounts may predate the schema's lowercase email normalization.
      user = await User.findOne({
        email: { $eq: email },
      }).collation({
        locale: 'en',
        strength: 2,
      })
    }

    const valid = await bcrypt.compare(password, user?.password ?? DUMMY_HASH)
    if (!user || !valid) {
      return res.status(400).json({ message: 'Invalid credentials' })
    }

    issueSession(res, user, 200)
  } catch (error) {
    console.error('Login Error:', error)
    res.status(500).json({ message: 'Error logging in' })
  }
}

exports.getUserInfo = async (req, res) => {
  try {
    const user = await User.findById(toObjectId(req.user.id)).lean()

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.status(200).json(toPublicUser(user))
  } catch (error) {
    console.error('GetUser Error:', error)
    res.status(500).json({ message: 'Error fetching user info' })
  }
}

// Exchanges a valid refresh cookie for a new access token (and rotates the cookie).
exports.refreshToken = async (req, res) => {
  const token = readRefreshCookie(req)
  if (!token) {
    return res.status(401).json({ message: 'No refresh token' })
  }

  try {
    const decoded = verifyRefreshToken(token)
    if (!decoded) {
      clearRefreshCookie(res)
      return res.status(401).json({ message: 'Invalid refresh token' })
    }

    // One DB read per refresh (every ~15 min) also catches deleted accounts.
    const userId = toObjectId(decoded.id)
    if (!userId) {
      clearRefreshCookie(res)
      return res.status(401).json({ message: 'Invalid refresh token' })
    }

    const user = await User.findById(userId).select('_id tokenVersion').lean()
    // Missing user, or token issued before the last logout/revocation.
    if (!user || (decoded.v ?? 0) !== (user.tokenVersion ?? 0)) {
      clearRefreshCookie(res)
      return res.status(401).json({ message: 'User not found' })
    }

    setRefreshCookie(res, user._id, user.tokenVersion ?? 0)
    res.json({ token: signAccessToken(user._id) })
  } catch {
    clearRefreshCookie(res)
    res.status(401).json({ message: 'Invalid refresh token' })
  }
}

exports.logoutUser = async (req, res) => {
  // Revoke server-side too: bumping the version invalidates every refresh token.
  try {
    const token = readRefreshCookie(req)
    const decoded = token ? verifyRefreshToken(token) : null
    const userId = toObjectId(decoded?.id)
    if (userId) {
      await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } })
    }
  } catch {
    // Invalid/expired cookie: nothing to revoke.
  }
  clearRefreshCookie(res)
  res.status(200).json({ message: 'Logged out' })
}
