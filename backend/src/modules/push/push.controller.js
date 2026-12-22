const crypto = require('crypto')
const { env } = require('../../config/env')
const { sendError, sendMessage } = require('../../utils/http')
const PushSubscription = require('./push.model')
const { pushEnabled, runDue } = require('./push.service')
const { dailyMarker, weeklyMarker } = require('./push.logic')

const MAX_DEVICES = 10

const publicPrefs = (s) => ({
  hour: s.hour ?? null,
  weekly: Boolean(s.weekly),
  alerts: Boolean(s.alerts),
})

exports.config = (_req, res) => {
  res.json({
    enabled: pushEnabled(),
    publicKey: pushEnabled() ? env.vapidPublicKey : null,
  })
}

// This device's saved preferences (null when it isn't subscribed).
exports.status = async (req, res) => {
  const sub = await PushSubscription.findOne({
    endpoint: { $eq: req.valid.query.endpoint },
    userId: { $eq: req.userId },
  }).lean()
  res.json(sub ? publicPrefs(sub) : null)
}

exports.subscribe = async (req, res) => {
  if (!pushEnabled()) return sendError(res, 503, 'Reminders are not set up yet')
  const userId = req.userId
  const body = req.valid.body
  const mine = await PushSubscription.countDocuments({
    userId: { $eq: userId },
  })
  const known = await PushSubscription.exists({
    endpoint: { $eq: body.endpoint },
    userId: { $eq: userId },
  })
  if (!known && mine >= MAX_DEVICES) {
    return sendError(
      res,
      400,
      `You can get reminders on up to ${MAX_DEVICES} devices`
    )
  }
  // The same browser signing in as another account takes the subscription over, with
  // none of the previous owner's settings: drop the old row so defaults apply.
  await PushSubscription.deleteOne({
    endpoint: { $eq: body.endpoint },
    userId: { $ne: userId },
  })
  // Saving never fires a reminder straight away: a time already past today counts as done.
  const markers = {
    ...(body.hour !== undefined && {
      lastDaily: dailyMarker(body.tz, body.hour),
    }),
    ...(body.weekly && { lastWeekly: weeklyMarker(body.tz) }),
  }
  const sub = await PushSubscription.findOneAndUpdate(
    { endpoint: { $eq: body.endpoint } },
    { $set: { ...body, ...markers, userId } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).lean()
  res.status(201).json(publicPrefs(sub))
}

exports.update = async (req, res) => {
  const { endpoint, hour, weekly, alerts } = req.valid.body
  const current = await PushSubscription.findOne({
    endpoint: { $eq: endpoint },
    userId: { $eq: req.userId },
  }).lean()
  if (!current) return sendError(res, 404, "We couldn't find this device")
  // Markers only move when the setting actually changes (re-saving the same hour must
  // not re-arm today's reminder).
  const hourChanged = hour !== undefined && hour !== (current.hour ?? null)
  const weeklyOn = weekly === true && !current.weekly
  const sub = await PushSubscription.findOneAndUpdate(
    { _id: current._id },
    {
      $set: {
        ...(hour !== undefined && { hour }),
        ...(hourChanged && { lastDaily: dailyMarker(current.tz, hour) }),
        ...(weekly !== undefined && { weekly }),
        ...(weeklyOn && { lastWeekly: weeklyMarker(current.tz) }),
        ...(alerts !== undefined && { alerts }),
      },
    },
    { returnDocument: 'after' }
  ).lean()
  res.json(publicPrefs(sub ?? current))
}

exports.unsubscribe = async (req, res) => {
  await PushSubscription.deleteOne({
    endpoint: { $eq: req.valid.body.endpoint },
    userId: { $eq: req.userId },
  })
  sendMessage(res, 'Reminders turned off on this device')
}

// Scheduler entry point: not a user session, so it is guarded by a shared secret
// (compared in constant time). Without PUSH_CRON_SECRET configured it is closed.
const sameSecret = (given) => {
  if (!env.pushCronSecret || typeof given !== 'string') return false
  const digest = (v) => crypto.createHash('sha256').update(v).digest()
  return crypto.timingSafeEqual(digest(given), digest(env.pushCronSecret))
}
exports.run = async (req, res) => {
  if (!sameSecret(req.get('x-cron-secret'))) {
    return sendError(res, 401, 'Not allowed')
  }
  res.json(await runDue())
}
