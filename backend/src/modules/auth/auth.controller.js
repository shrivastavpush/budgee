const User = require('./user.model')
const { sendError, sendMessage, MESSAGES } = require('../../utils/http')
const { toObjectId } = require('../../utils/objectId')
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const {
  exchangeGoogleCode,
  verifyGoogleToken,
} = require('../../utils/googleToken')
const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const Budget = require('../budget/budget.model')
const Goal = require('../goal/goal.model')
const Account = require('../account/account.model')
const AccountSnapshot = require('../account/account.snapshot.model')
const PushSubscription = require('../push/push.model')
const Category = require('../category/category.model')
const Recurring = require('../recurring/recurring.model')
const ImportMapping = require('../import/import.mapping.model')
const Group = require('../group/group.model')
const imagekit = require('../../config/imagekit')
const { toPublicUser } = require('../../utils/userResponse')
const { env } = require('../../config/env')
const {
  signAccessToken,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  readRefreshCookie,
} = require('../../utils/tokens')

// Signing in to a paused account switches it back on.
const reactivate = async (user) => {
  if (!user.deactivatedAt) return {}
  user.deactivatedAt = null
  await user.save()
  return { reactivated: true }
}

// Used to equalise timing when the email doesn't exist (prevents user enumeration).
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', User.BCRYPT_ROUNDS)

// Short-lived access token in the body, long-lived refresh token in an httpOnly cookie.
const issueSession = (res, user, status, extra = {}) => {
  setRefreshCookie(res, user._id, user.tokenVersion ?? 0)
  res.status(status).json({
    ...extra,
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

    issueSession(res, user, 200, await reactivate(user))
  } catch (error) {
    next(error)
  }
}

const googleProfileFromCode = async (code, origin) => {
  const idToken = await exchangeGoogleCode(code, origin)
  return idToken ? verifyGoogleToken(idToken) : null
}

// Sign in or sign up with a Google popup authorization code. The backend exchanges
// the code and verifies Google's ID token before linking or creating an account.
exports.googleLogin = async (req, res, next) => {
  if (!env.googleClientId || !env.googleClientSecret) {
    return sendError(res, 503, "Google sign-in isn't available right now")
  }
  try {
    const profile = await googleProfileFromCode(
      req.valid.body.code,
      req.get('origin')
    )
    if (!profile)
      return sendError(res, 401, "We couldn't verify your Google sign-in")

    let user = await User.findOne({ googleId: { $eq: profile.sub } })
    if (!user) user = await User.findOne({ email: { $eq: profile.email } })
    if (user) {
      if (!user.googleId) {
        user.googleId = profile.sub
        if (!user.profileImageUrl && profile.picture) {
          user.profileImageUrl = profile.picture
        }
        await user.save()
      }
      return issueSession(res, user, 200, await reactivate(user))
    }

    user = await User.create({
      fullName: profile.name.slice(0, 100),
      email: profile.email,
      password: crypto.randomBytes(32).toString('hex'),
      googleId: profile.sub,
      profileImageUrl: profile.picture || null,
    })
    issueSession(res, user, 201)
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(res, 409, 'An account with this email already exists')
    }
    next(error)
  }
}

exports.getUserInfo = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).lean()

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

  // A bad, expired or revoked token ends the session. Anything else (a database that is
  // still waking up, a timeout) must NOT: clearing the cookie there signed people out
  // whenever the first request after a restart hit a cold server.
  let decoded
  try {
    decoded = verifyRefreshToken(token)
  } catch {
    decoded = null
  }
  const userId = toObjectId(decoded?.id)
  if (!decoded || !userId) {
    clearRefreshCookie(res)
    return sendError(res, 401, MESSAGES.sessionExpired)
  }

  try {
    // One DB read per refresh (every ~15 min) also catches deleted accounts.
    const user = await User.findById(userId).select('_id tokenVersion').lean()
    // Missing user, or token issued before the last logout/revocation.
    if (!user || (decoded.v ?? 0) !== (user.tokenVersion ?? 0)) {
      clearRefreshCookie(res)
      return sendError(res, 401, MESSAGES.sessionExpired)
    }

    setRefreshCookie(res, user._id, user.tokenVersion ?? 0)
    res.json({ token: signAccessToken(user._id) })
  } catch (error) {
    console.error('Refresh failed:', error)
    sendError(res, 503, 'Budgee is starting up. Please try again in a moment')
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
    const update = { ...req.valid.body }
    const removingPhoto = update.profileImageUrl === null
    if (removingPhoto) update.profileImageFileId = null
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: update },
      { returnDocument: removingPhoto ? 'before' : 'after' }
    )
      .select('+profileImageFileId')
      .lean()
    if (!user) return sendError(res, 404, "We couldn't find your account")
    if (removingPhoto) {
      await imagekit.deleteQuietly(user.profileImageFileId)
      user.profileImageUrl = null
    }
    res.status(200).json(toPublicUser(user))
  } catch (error) {
    next(error)
  }
}

// Needs the current password. Revokes every other session (bumps tokenVersion) and
// signs this device back in, so only the other devices have to log in again.
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body
  const user = await User.findById(req.userId)
  if (!user) return sendError(res, 404, "We couldn't find your account")
  if (!(await user.comparePassword(currentPassword))) {
    return sendError(res, 400, 'Your current password is incorrect')
  }
  user.password = newPassword // hashed by the model's pre-save hook
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  await user.save()
  issueSession(res, user, 200)
}

// Pause (data kept, signing in again reactivates) or permanently erase the account and
// everything it owns. Asks for the password, or a fresh Google code for accounts
// linked to Google. Every refresh token is revoked either way.
exports.closeAccount = async (req, res) => {
  const { mode, password, code } = req.valid.body
  const user = await User.findById(req.userId).select('+profileImageFileId')
  if (!user) return sendError(res, 404, "We couldn't find your account")

  let confirmed = false
  if (code && user.googleId) {
    if (!env.googleClientId || !env.googleClientSecret) {
      return sendError(res, 503, "Google sign-in isn't available right now")
    }
    const profile = await googleProfileFromCode(code, req.get('origin'))
    confirmed = profile?.sub === user.googleId
  } else if (password) {
    confirmed = await user.comparePassword(password)
  }
  if (!confirmed) {
    return sendError(res, 400, "We couldn't confirm it's you. Please try again")
  }

  if (mode === 'deactivate') {
    user.deactivatedAt = new Date()
    user.tokenVersion = (user.tokenVersion ?? 0) + 1
    await user.save()
  } else {
    const userId = user._id
    await Promise.all(
      [
        Income,
        Expense,
        Budget,
        Goal,
        Account,
        AccountSnapshot,
        PushSubscription,
        Category,
        Recurring,
        ImportMapping,
        Group,
      ].map((M) => M.deleteMany({ userId: { $eq: userId } }))
    )
    await User.deleteOne({ _id: userId })
    await imagekit.deleteQuietly(user.profileImageFileId)
  }
  clearRefreshCookie(res)
  sendMessage(
    res,
    mode === 'deactivate'
      ? 'Your account is paused. Sign in anytime to turn it back on.'
      : 'Your account and data were deleted.'
  )
}
