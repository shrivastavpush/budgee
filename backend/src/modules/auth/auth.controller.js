const User = require('./user.model')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { toObjectId } = require('../../utils/objectId')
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

exports.registerUser = async (req, res, next) => {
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
      return sendError(res, 409, 'An account with this email already exists')
    }

    const user = await User.create({
      fullName,
      email,
      password,
    })

    issueSession(res, user, 201)
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(res, 409, 'An account with this email already exists')
    }
    next(error)
  }
}

exports.loginUser = async (req, res, next) => {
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
      return sendError(res, 400, 'Incorrect email or password')
    }

    issueSession(res, user, 200)
  } catch (error) {
    next(error)
  }
}

exports.getUserInfo = async (req, res, next) => {
  try {
    const user = await User.findById(toObjectId(req.user.id)).lean()

    if (!user) {
      return sendError(res, 404, "We couldn't find your account")
    }

    res.status(200).json(toPublicUser(user))
  } catch (error) {
    next(error)
  }
}

// Exchanges a valid refresh cookie for a new access token (and rotates the cookie).
exports.refreshToken = async (req, res) => {
  const token = readRefreshCookie(req)
  if (!token) {
    return sendError(res, 401, MESSAGES.sessionExpired)
  }

  try {
    const decoded = verifyRefreshToken(token)
    if (!decoded) {
      clearRefreshCookie(res)
      return sendError(res, 401, MESSAGES.sessionExpired)
    }

    // One DB read per refresh (every ~15 min) also catches deleted accounts.
    const userId = toObjectId(decoded.id)
    if (!userId) {
      clearRefreshCookie(res)
      return sendError(res, 401, MESSAGES.sessionExpired)
    }

    const user = await User.findById(userId).select('_id tokenVersion').lean()
    // Missing user, or token issued before the last logout/revocation.
    if (!user || (decoded.v ?? 0) !== (user.tokenVersion ?? 0)) {
      clearRefreshCookie(res)
      return sendError(res, 401, MESSAGES.sessionExpired)
    }

    setRefreshCookie(res, user._id, user.tokenVersion ?? 0)
    res.json({ token: signAccessToken(user._id) })
  } catch {
    clearRefreshCookie(res)
    sendError(res, 401, MESSAGES.sessionExpired)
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
  sendMessage(res, 'Logged out')
}

// Name and photo removal (a new photo goes through upload-image). Never the email.
exports.updateProfile = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      toObjectId(req.user.id),
      { $set: req.valid.body },
      { returnDocument: 'after' }
    ).lean()
    if (!user) return sendError(res, 404, "We couldn't find your account")
    res.status(200).json(toPublicUser(user))
  } catch (error) {
    next(error)
  }
}

// Needs the current password. Revokes every other session (bumps tokenVersion) and
// signs this device back in, so only the other devices have to log in again.
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.valid.body
    const user = await User.findById(toObjectId(req.user.id))
    if (!user) return sendError(res, 404, "We couldn't find your account")
    if (!(await user.comparePassword(currentPassword))) {
      return sendError(res, 400, 'Your current password is incorrect')
    }
    user.password = newPassword // hashed by the model's pre-save hook
    user.tokenVersion = (user.tokenVersion ?? 0) + 1
    await user.save()
    issueSession(res, user, 200)
  } catch (error) {
    next(error)
  }
}
