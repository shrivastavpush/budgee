const Account = require('./account.model')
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

exports.listAccounts = async (req, res) => {
  const accounts = await Account.find({ userId: { $eq: req.userId } })
    .sort({ createdAt: 1 })
    .lean()
  const { assetsCents, liabilitiesCents, netCents } = netWorth(accounts)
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
  sendMessage(res, 'Account deleted successfully')
}
