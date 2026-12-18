const Account = require('./account.model')
const Snapshot = require('./account.snapshot.model')
const { dayKey } = require('../../utils/timezone')
const { netWorth, LIABILITY_KINDS } = require('./account.logic')
const { sendError, sendMessage } = require('../../utils/http')
const { fromCents } = require('../../utils/money')
const { toObjectId } = require('../../utils/objectId')

const MAX_ACCOUNTS = 30
const NOT_FOUND = "We couldn't find that account"

const publicAccount = (a) => ({
  id: a._id,
  name: a.name,
  kind: a.kind,
  liability: LIABILITY_KINDS.includes(a.kind),
  balance: fromCents(a.balanceCents),
  updatedAt: a.updatedAt,
})

const idOf = (req) => toObjectId(req.params?.id)

// The app is INR-only, so days are India's (as with the transactions overview).
const ZONE = 'Asia/Kolkata'
const MAX_HISTORY_DAYS = 365

// Keep today's net-worth point current. Never fails the request it rides on.
const recordSnapshot = async (userId, accounts) => {
  try {
    const { assetsCents, liabilitiesCents, netCents } = netWorth(accounts)
    await Snapshot.updateOne(
      { userId: { $eq: userId }, date: dayKey(ZONE) },
      { $set: { assetsCents, liabilitiesCents, netCents } },
      { upsert: true }
    )
  } catch (error) {
    console.error('Net worth snapshot failed:', error.message)
  }
}

const snapshotNow = async (userId) =>
  recordSnapshot(userId, await Account.find({ userId: { $eq: userId } }).lean())

exports.listAccounts = async (req, res) => {
  const accounts = await Account.find({ userId: { $eq: req.userId } })
    .sort({ createdAt: 1 })
    .lean()
  const { assetsCents, liabilitiesCents, netCents } = netWorth(accounts)
  if (accounts.length) await recordSnapshot(req.userId, accounts)
  res.json({
    items: accounts.map(publicAccount),
    assets: fromCents(assetsCents),
    liabilities: fromCents(liabilitiesCents),
    netWorth: fromCents(netCents),
  })
}

exports.createAccount = async (req, res) => {
  const userId = req.userId
  if (
    (await Account.countDocuments({ userId: { $eq: userId } })) >= MAX_ACCOUNTS
  ) {
    return sendError(res, 400, `You can add up to ${MAX_ACCOUNTS} accounts`)
  }
  const account = await Account.create({ ...req.valid.body, userId })
  await snapshotNow(userId)
  res.status(201).json(publicAccount(account.toObject()))
}

exports.updateAccount = async (req, res) => {
  const _id = idOf(req)
  if (!_id) return sendError(res, 404, NOT_FOUND)
  const account = await Account.findOneAndUpdate(
    { _id: { $eq: _id }, userId: { $eq: req.userId } },
    { $set: req.valid.body },
    { returnDocument: 'after', runValidators: true }
  ).lean()
  if (!account) return sendError(res, 404, NOT_FOUND)
  await snapshotNow(req.userId)
  res.json(publicAccount(account))
}

exports.deleteAccount = async (req, res) => {
  const _id = idOf(req)
  if (!_id) return sendError(res, 404, NOT_FOUND)
  const deleted = await Account.findOneAndDelete({
    _id: { $eq: _id },
    userId: { $eq: req.userId },
  }).lean()
  if (!deleted) return sendError(res, 404, NOT_FOUND)
  await snapshotNow(req.userId)
  sendMessage(res, 'Account deleted successfully')
}

// Net worth over the last `days` days (default 90): [{ date, netWorth }], oldest first.
exports.history = async (req, res) => {
  const days = Math.min(req.valid.query.days, MAX_HISTORY_DAYS)
  const from = dayKey(ZONE, new Date(Date.now() - days * 864e5))
  const rows = await Snapshot.find({
    userId: { $eq: req.userId },
    date: { $gte: from },
  })
    .sort({ date: 1 })
    .select('date netCents')
    .lean()
  res.json({
    items: rows.map((r) => ({ date: r.date, netWorth: fromCents(r.netCents) })),
  })
}
