const mongoose = require('mongoose')

const { KINDS } = require('./account.logic')

// An account is a manually kept balance (cash, bank, card, loan...). It is not linked
// to transactions, so income, expenses and budgets are untouched; it only feeds the
// net-worth figure. `balanceCents` is always >= 0: for a credit card or loan it is
// the amount owed.
const AccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    kind: { type: String, enum: KINDS, required: true },
    balanceCents: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Enter a valid amount',
      },
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Account', AccountSchema)
