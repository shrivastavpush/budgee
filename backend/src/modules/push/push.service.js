const webpush = require('web-push')
const { env } = require('../../config/env')
const PushSubscription = require('./push.model')
const Expense = require('../expense/expense.model')
const Income = require('../income/income.model')
const { fromCents } = require('../../utils/money')
const { DAY } = require('../../utils/recurrence')
const {
  dueKinds,
  localParts,
  weeklyMessage,
  DAILY_MESSAGE,
} = require('./push.logic')

const SEND_TIMEOUT_MS = 10_000

const pushEnabled = () =>
  Boolean(env.vapidPublicKey && env.vapidPrivateKey && env.vapidSubject)

// Did the user already record something today (their day)? Then no nudge.
const loggedToday = async (userId, tz, today) => {
  const latest = await Promise.all(
    [Expense, Income].map((Model) =>
      Model.findOne({ userId: { $eq: userId } })
        .sort({ date: -1 })
        .select('date')
        .lean()
    )
  )
  return latest.some((row) => row && localParts(tz, row.date).date === today)
}

const weeklySpend = async (userId, now) => {
  const week = new Date(now.getTime() - 7 * DAY)
  const rows = await Expense.aggregate([
    {
      $match: {
        userId: { $eq: userId },
        date: { $gte: new Date(now.getTime() - 14 * DAY) },
      },
    },
    {
      $group: {
        _id: { $gte: ['$date', week] },
        cents: { $sum: '$amountCents' },
      },
    },
  ])
  const cents = (recent) => rows.find((r) => r._id === recent)?.cents ?? 0
  return { spent: fromCents(cents(true)), before: fromCents(cents(false)) }
}

const send = async (sub, message, tag) => {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({ ...message, url: '/dashboard', tag }),
      {
        vapidDetails: {
          subject: env.vapidSubject,
          publicKey: env.vapidPublicKey,
          privateKey: env.vapidPrivateKey,
        },
        TTL: 6 * 60 * 60,
        urgency: 'low',
        timeout: SEND_TIMEOUT_MS, // one slow push service must not stall the whole run
      }
    )
    return true
  } catch (error) {
    // The device unsubscribed or the browser dropped the subscription: forget it.
    if (error.statusCode === 404 || error.statusCode === 410) {
      await PushSubscription.deleteOne({ _id: sub._id })
    } else {
      console.error('Push failed:', error.statusCode ?? error.message)
    }
    return false
  }
}

// What to send for this kind right now, or null when there is nothing worth saying.
const messageFor = async (kind, sub, date, now) => {
  if (kind === 'daily') {
    return (await loggedToday(sub.userId, sub.tz, date)) ? null : DAILY_MESSAGE
  }
  const { spent, before } = await weeklySpend(sub.userId, now)
  return weeklyMessage(spent, before)
}

// Each kind goes out once per local day. The day is claimed with a conditional update
// before sending, so two overlapping runs (a slow run plus the next cron tick) can't
// both send it; a failed send gives the claim back so the next run retries.
const sendDue = async (sub, now) => {
  const { due, date } = dueKinds(sub, now)
  let sent = 0
  for (const kind of due) {
    const mark = kind === 'daily' ? 'lastDaily' : 'lastWeekly'
    const claim = await PushSubscription.updateOne(
      { _id: sub._id, [mark]: { $ne: date } },
      { $set: { [mark]: date } }
    )
    if (claim.modifiedCount === 0) continue // another run has it
    const release = () =>
      PushSubscription.updateOne(
        { _id: sub._id },
        { $set: { [mark]: sub[mark] ?? null } }
      )
    let message
    try {
      message = await messageFor(kind, sub, date, now)
    } catch (error) {
      console.error('Reminder failed:', error.message)
      await release()
      continue
    }
    // Nothing to say today still counts as handled, so it isn't re-checked each run.
    if (!message) continue
    if (await send(sub, message, kind)) sent++
    else await release()
  }
  return sent
}

// Called by an external scheduler (see .github/workflows/reminders.yml): sends whatever
// reminders are due right now. Safe to call often: each kind goes out once per day.
const runDue = async (now = new Date()) => {
  if (!pushEnabled()) return { enabled: false, sent: 0 }
  const subs = await PushSubscription.find({
    $or: [{ hour: { $ne: null } }, { weekly: true }],
  }).lean()
  let sent = 0
  const CHUNK = 20
  for (let i = 0; i < subs.length; i += CHUNK) {
    const counts = await Promise.all(
      subs.slice(i, i + CHUNK).map((sub) => sendDue(sub, now))
    )
    sent += counts.reduce((a, b) => a + b, 0)
  }
  return { enabled: true, checked: subs.length, sent }
}

module.exports = { pushEnabled, runDue }
